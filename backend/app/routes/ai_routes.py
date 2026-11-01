import os
import uuid
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename

from app import db
from app.ai.civic_assistant import handle_civic_chat
from app.ai.nlp_classifier import classify_complaint
from app.ai.vision_service import analyze_civic_image, synthesize_multimodal_complaint
from app.ai.audio_service import transcribe_audio_file
from app.models.department import Department

ai_bp = Blueprint('ai', __name__)

@ai_bp.route('/chat', methods=['POST'])
def civic_assistant_chat():
    data = request.get_json() or {}
    message = data.get('message', '').strip()
    language = data.get('language', 'en')
    
    if not message:
        return jsonify({'error': 'Message required'}), 400
        
    result = handle_civic_chat(message, language=language, db_session=db.session)
    return jsonify(result), 200

@ai_bp.route('/classify-text', methods=['POST'])
def test_classifier():
    data = request.get_json() or {}
    title = data.get('title', '')
    desc = data.get('description', '')
    res = classify_complaint(title, desc)
    return jsonify(res), 200

@ai_bp.route('/analyze-image', methods=['POST'])
def analyze_image_endpoint():
    """
    AI Vision Endpoint for Citizen Complaint Photos.
    Accepts:
    - multipart/form-data with 'file'
    OR
    - JSON with 'image_url' (or 'image_path') and optional 'hint'
    """
    hint = ""
    local_path = ""
    filename = ""

    # Case A: Direct file upload
    if 'file' in request.files:
        file = request.files['file']
        if file.filename != '':
            ext = file.filename.rsplit('.', 1)[1].lower() if '.' in file.filename else 'jpg'
            filename = f"vision_{uuid.uuid4().hex[:10]}_{secure_filename(file.filename)}"
            upload_folder = current_app.config['UPLOAD_FOLDER']
            os.makedirs(upload_folder, exist_ok=True)
            local_path = os.path.join(upload_folder, filename)
            file.save(local_path)
            hint = request.form.get('hint', '')
    # Case B: JSON reference to already uploaded file
    else:
        data = request.get_json() or {}
        image_url = data.get('image_url') or data.get('image_path') or ''
        hint = data.get('hint', '')
        filename = data.get('filename', '')
        if not image_url and not filename:
            return jsonify({'error': 'No image provided for analysis'}), 400
        local_path = image_url

    analysis = analyze_civic_image(local_path, filename=filename, user_hint=hint)

    # Attach database department ID if found
    if analysis.get('is_civic_issue') and analysis.get('department_code'):
        dept = Department.query.filter_by(code=analysis['department_code']).first()
        if dept:
            analysis['department_id'] = dept.id
            analysis['department_name_ta'] = dept.name_ta
            analysis['sla_hours'] = dept.sla_hours

    # If filename is available and file was saved, return file_url
    if filename:
        analysis['image_url'] = f"/uploads/{filename}"

    return jsonify(analysis), 200


@ai_bp.route('/transcribe', methods=['POST'])
def transcribe_endpoint():
    """
    Audio Transcription Endpoint.
    Accepts audio file or returns provider status.
    """
    language = request.form.get('language') or (request.json and request.json.get('language')) or 'en'
    
    if 'file' in request.files:
        file = request.files['file']
        if file.filename != '':
            ext = file.filename.rsplit('.', 1)[1].lower() if '.' in file.filename else 'wav'
            filename = f"voice_{uuid.uuid4().hex[:10]}.{ext}"
            upload_folder = current_app.config['UPLOAD_FOLDER']
            os.makedirs(upload_folder, exist_ok=True)
            local_path = os.path.join(upload_folder, filename)
            file.save(local_path)

            result = transcribe_audio_file(local_path, language=language)
            result['audio_url'] = f"/uploads/{filename}"
            return jsonify(result), 200

    return jsonify({
        'error': 'No audio file provided',
        'provider': 'none'
    }), 400


@ai_bp.route('/synthesize', methods=['POST'])
def synthesize_multimodal():
    """
    Consolidates voice transcript, image visual defect, and citizen notes
    into a structured, non-repetitive complaint preview.
    """
    data = request.get_json() or {}
    voice_text = data.get('voice_text', '')
    image_analysis = data.get('image_analysis', {})
    manual_notes = data.get('manual_notes', '')
    language = data.get('language', 'en')

    result = synthesize_multimodal_complaint(
        voice_text=voice_text,
        image_analysis=image_analysis,
        manual_notes=manual_notes,
        language=language
    )

    # Attach department DB info
    dept_code = result.get('department_code')
    if dept_code:
        dept = Department.query.filter_by(code=dept_code).first()
        if dept:
            result['department_id'] = dept.id
            result['department_name'] = dept.name
            result['department_name_ta'] = dept.name_ta
            result['sla_hours'] = dept.sla_hours

    return jsonify(result), 200
