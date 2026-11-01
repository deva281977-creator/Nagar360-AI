import re
import os
import requests
from app.ai.nlp_classifier import classify_complaint, DEPARTMENT_PROFILES

def handle_civic_chat(message, language='en', db_session=None):
    """
    Processes citizen queries regarding municipal services, complaint tracking,
    department routing, SLA, and escalation procedures.
    Supports English and Tamil.
    """
    msg_clean = message.strip()
    msg_lower = msg_clean.lower()
    
    # 1. Check for Complaint Tracking Code (e.g., NG-2026-1001 or MC-2026-0001)
    code_match = re.search(r'\b(NG|MC)-\d{4}-\d{3,5}\b', msg_clean, re.IGNORECASE)
    if code_match and db_session:
        code = code_match.group(0).upper()
        from app.models.complaint import Complaint
        from app.models.master_complaint import MasterComplaint
        
        if code.startswith('NG'):
            comp = db_session.query(Complaint).filter_by(complaint_code=code).first()
            if comp:
                officer_name = comp.officer.user.name if (comp.officer and comp.officer.user) else "Pending Assignment"
                dept_name = comp.department.name if comp.department else "Municipal Corp"
                status_formatted = comp.status.replace('_', ' ').title()
                
                if language == 'ta':
                    reply = (
                        f"🔍 **புகார் நிலை: {comp.complaint_code}**\n\n"
                        f"• **தலைப்பு:** {comp.title}\n"
                        f"• **துறை:** {comp.department.name_ta if comp.department else dept_name}\n"
                        f"• **தற்போதைய நிலை:** {status_formatted}\n"
                        f"• **முன்னுரிமை:** {comp.priority_level.upper()} (மதிப்பெண்: {comp.priority_score}/100)\n"
                        f"• **பொறுப்பு அலுவலர்:** {officer_name}\n"
                        f"• **இணைக்கப்பட்ட முதன்மைப் புகார்:** #{comp.master_complaint.master_code if comp.master_complaint else 'தனிப்பட்ட புகார்'}\n\n"
                        f"தீர்வு குறித்த கூடுதல் தகவல்களுக்கு உங்கள் 'My Complaints' பக்கத்தைப் பார்வையிடவும்."
                    )
                else:
                    reply = (
                        f"🔍 **Complaint Status: {comp.complaint_code}**\n\n"
                        f"• **Title:** {comp.title}\n"
                        f"• **Department:** {dept_name}\n"
                        f"• **Current Status:** **{status_formatted}**\n"
                        f"• **Priority Level:** {comp.priority_level.upper()} (Score: {comp.priority_score}/100)\n"
                        f"• **Responsible Officer:** {officer_name}\n"
                        f"• **Consolidated Master Issue:** #{comp.master_complaint.master_code if comp.master_complaint else 'Individual Ticket'}\n\n"
                        f"Visit 'My Complaints' in your citizen dashboard for full photo evidence and milestone timeline."
                    )
                return {
                    'response': reply,
                    'intent': 'tracking',
                    'complaint_code': code,
                    'status': comp.status
                }
                
        elif code.startswith('MC'):
            master = db_session.query(MasterComplaint).filter_by(master_code=code).first()
            if master:
                officer_name = master.officer.user.name if (master.officer and master.officer.user) else "Pending Assignment"
                status_formatted = master.status.replace('_', ' ').title()
                
                if language == 'ta':
                    reply = (
                        f"🏛️ **ஒருங்கிணைந்த முதன்மைப் புகார்: {master.master_code}**\n\n"
                        f"• **விவரம்:** {master.title}\n"
                        f"• **துறை:** {master.department.name_ta if master.department else 'மாநகராட்சி'}\n"
                        f"• **நிலை:** {status_formatted}\n"
                        f"• **பாதிக்கப்பட்ட குடிமக்கள்:** {master.unique_citizens_count} புகார்கள் இணைக்கப்பட்டுள்ளன\n"
                        f"• **பொதுமக்கள் உறுதிப்படுத்தல்:** {master.community_confirmations} வாக்குகள்\n"
                        f"• **ஒதுக்கப்பட்ட அலுவலர்:** {officer_name}"
                    )
                else:
                    reply = (
                        f"🏛️ **Master Complaint Status: {master.master_code}**\n\n"
                        f"• **Title:** {master.title}\n"
                        f"• **Department:** {master.department.name if master.department else 'Corporation'}\n"
                        f"• **Status:** **{status_formatted}**\n"
                        f"• **Citizens Impacted:** {master.unique_citizens_count} duplicate reports consolidated\n"
                        f"• **Community Confirmations:** {master.community_confirmations} active citizen votes\n"
                        f"• **Assigned Officer:** {officer_name}"
                    )
                return {
                    'response': reply,
                    'intent': 'tracking_master',
                    'complaint_code': code,
                    'status': master.status
                }

    # 2. Priority & Duplicate Explanation
    if any(k in msg_lower for k in ['priority', 'duplicate', 'how does it work', 'merge', 'master complaint', 'முன்னுரிமை']):
        if language == 'ta':
            reply = (
                "⚡ **நகர்360 ஸ்மார்ட் முன்னுரிமை மற்றும் போலித்தன்மை கண்டறிதல் முறை:**\n\n"
                "1. **ஒற்றைப் பிரச்சனை ஒருங்கிணைப்பு (Master Complaint):** ஒரே தெருவில் உள்ள பழுதடைந்த தெருவிளக்கு அல்லது சாக்கடை அடைப்பு குறித்து பல குடிமக்கள் புகார் அளித்தால், நகர்360 AI தானாகவே அவற்றை ஒரே 'முதன்மை புகாராக' இணைக்கும்.\n"
                "2. **குடிமக்கள் அடையாள எண்:** உங்கள் தனிப்பட்ட புகார் எண் அப்படியே பாதுகாக்கப்படும். பிரச்சனை தீர்க்கப்படும்போது அனைவருக்கும் உடனுக்குடன் தகவல் அனுப்பப்படும்.\n"
                "3. **முன்னுரிமை நிலைகள்:** Low (குறைவு), Medium (நடுத்தரம்), High (அதிகம்), Critical (மிக முக்கியம்).\n"
                "4. **பொதுமக்கள் ஆதரவு:** அருகில் உள்ள புகார்களை 'Confirm Issue' பொத்தானை அழுத்தி உறுதிப்படுத்தினால், முன்னுரிமை மதிப்பெண் தானாக அதிகரிக்கும்!"
            )
        else:
            reply = (
                "⚡ **Nagar360 Dynamic Priority & Consolidation Engine:**\n\n"
                "1. **One Master Issue:** When multiple residents report the same physical problem (e.g. a broken streetlight or open manhole), Nagar360's AI detects geographic proximity (<350m) and semantic text similarity, consolidating them into one **Master Complaint**.\n"
                "2. **Individual Ticket Integrity:** Every citizen retains their distinct complaint ID and receives real-time progress notifications.\n"
                "3. **Dynamic Priority Formula:** Priority scales automatically with:\n"
                "   • Base Hazard Severity (40%)\n"
                "   • Community Confirmations (25%)\n"
                "   • Number of Affected Citizens (20%)\n"
                "   • Unresolved Duration / SLA Breach (15%)\n"
                "4. **Single Officer Accountability:** One responsible officer is deployed rather than duplicate redundant work orders."
            )
        return {'response': reply, 'intent': 'explanation'}

    # 3. Escalation and SLA procedures
    if any(k in msg_lower for k in ['escalat', 'sla', 'delay', 'overdue', 'not resolved', 'complaint time', 'தாமதம்']):
        if language == 'ta':
            reply = (
                "⏱️ **நகர்360 சேவை உத்தரவாதம் (SLA) & மேல்முறையீட்டு நடைமுறை:**\n\n"
                "• **மின்சாரம் & தெருவிளக்கு:** 24 - 48 மணிநேரம்\n"
                "• **குடிநீர் & கசிவு:** 24 - 36 மணிநேரம்\n"
                "• **சுகாதாரம் & குப்பைக் கழிவு:** 24 மணிநேரம்\n"
                "• **சாக்கடை அடைப்பு:** 24 - 48 மணிநேரம்\n"
                "• **சாலை பராமரிப்பு & பள்ளங்கள்:** 72 மணிநேரம்\n\n"
                "📌 **மேல்முறையீடு:** குறிப்பிட்ட நேரத்திற்குள் பிரச்சனை தீர்க்கப்படாவிட்டால், புகார் தானாகவே துறைத் தலைவர் (Department Head) மற்றும் மண்டல கண்காணிப்பு பொறியாளருக்கு அனுப்பப்படும்."
            )
        else:
            reply = (
                "⏱️ **Service Level Agreement (SLA) & Escalation Hierarchy:**\n\n"
                "• **Sanitation & Waste Removal:** 24 Hours SLA\n"
                "• **Electricity & Streetlights:** 24 - 48 Hours SLA\n"
                "• **Water Supply Leaks:** 24 - 36 Hours SLA\n"
                "• **Drainage & Manholes:** 24 - 48 Hours SLA\n"
                "• **Road Potholes & Damage:** 72 Hours SLA\n\n"
                "📌 **Automatic Escalation:** If an issue remains unresolved beyond its SLA window, the ticket turns High/Critical and is automatically escalated to the Department Head and Municipal Commissioner."
            )
        return {'response': reply, 'intent': 'escalation'}

    # 4. Voice & Vision AI Assistance queries
    if any(k in msg_lower for k in ['voice', 'microphone', 'speak', 'audio', 'image', 'photo', 'camera', 'vision', 'குரல்', 'புகைப்படம்', 'பேச']):
        if language == 'ta':
            reply = (
                "🎙️ **நகர்360 குரல் & புகைப்பட AI புகார் முறை:**\n\n"
                "1. **குரல் மூலம் புகார் (Voice-to-Text):** 'Report Issue' பக்கத்தில் உள்ள மைக்ரோஃபோன் பொத்தானை அழுத்தி, தமிழில் அல்லது ஆங்கிலத்தில் உங்கள் பிரச்சனையை பேசலாம். AI உங்கள் குரலை உரையாக மாற்றி தானாகவே தலைப்பு மற்றும் துறையை வகைப்படுத்தும்.\n"
                "2. **AI புகைப்பட பகுப்பாய்வு (Vision AI):** உங்கள் மொபைல் கேமரா மூலம் பழுதடைந்த சாலை, குப்பை தேக்கம், குடிநீர் கசிவு அல்லது தெருவிளக்கு புகைப்படத்தை பதிவேற்றினால், AI பிரச்சனையை கண்டறிந்து தீவிரத்தை கணக்கிடும்.\n"
                "3. **ஒருங்கிணைந்த முறை (Smart Voice + Image ⚡):** புகைப்படத்துடன் உங்கள் குரல் விளக்கத்தையும் இணைத்து ஒரே முழுமையான புகாராக சமர்ப்பிக்கலாம்!\n\n"
                "👉 இப்போது 'Report Issue' பக்கத்திற்கு சென்று முயற்சி செய்யவும்."
            )
        else:
            reply = (
                "🎙️ **Nagar360 AI Voice & Vision Reporting Guide:**\n\n"
                "1. **Voice-to-Text Complaint:** In the 'Report an Issue' page, click the microphone button and explain the issue naturally in **Tamil** or **English**. The AI transcribes your speech and auto-structures title, category, and department.\n"
                "2. **AI Vision Defect Identification:** Upload a photograph or capture with your phone camera (e.g. potholes, garbage dumps, pipeline leaks, dark streetlights). Nagar360 Vision identifies the visible damage and suggests severity.\n"
                "3. **Smart Voice + Image Synthesis (⚡):** Combine visual evidence with your voice testimony for a consolidated, non-repetitive report.\n\n"
                "👉 Navigate to **'Report a Complaint'** to test these smart reporting features!"
            )
        return {'response': reply, 'intent': 'voice_vision_guidance'}

    # 5. Department routing assistant for citizen descriptions
    analysis = classify_complaint(msg_clean, msg_clean)
    if analysis['confidence'] >= 0.60:
        dept_code = analysis['dept_code']
        dept_name = analysis['department_name']
        cat = analysis['category']
        sev = analysis['severity']
        
        if language == 'ta':
            reply = (
                f"💡 **AI பரிந்துரை:**\n\n"
                f"உங்கள் பிரச்சனை **{dept_name}** துறைக்கு உரியது.\n"
                f"• **பரிந்துரைக்கப்படும் வகை:** {cat}\n"
                f"• **கணிக்கப்பட்ட தீவிரம்:** {sev.upper()}\n\n"
                f"நீங்கள் இப்போது 'Report Issue' பக்கத்தில் சென்று இந்தப் புகாரை பதிவு செய்யலாமா?"
            )
        else:
            reply = (
                f"💡 **AI Civic Recommendation:**\n\n"
                f"Based on your description, this issue belongs to the **{dept_name}** department.\n\n"
                f"• **Recommended Category:** `{cat}`\n"
                f"• **Predicted Severity:** `{sev.upper()}`\n"
                f"• **Confidence:** {round(analysis['confidence'] * 100)}%\n\n"
                f"Would you like to head to the **'Report a Complaint'** page to submit this with photo and GPS location?"
            )
        return {
            'response': reply,
            'intent': 'routing_guidance',
            'suggested_department': dept_name,
            'suggested_category': cat,
            'severity': sev
        }

    # 5. General greeting & help fallback
    if language == 'ta':
        reply = (
            "வணக்கம்! நான் உங்கள் நகர்360 AI குடிமக்கள் உதவியாளர்.\n\n"
            "நான் உங்களுக்கு பின்வருவனவற்றில் உதவ முடியும்:\n"
            "1. **புகார் நிலையை அறிய:** உங்கள் புகார் எண்ணை உள்ளிடவும் (எ.கா: `NG-2026-1001`)\n"
            "2. **துறை வழிகாட்டல்:** உங்கள் பிரச்சனையை விவரிக்கவும் (எ.கா: 'தெருவிளக்கு எரியவில்லை' அல்லது 'குடிநீர் குழாய் உடைந்துள்ளது')\n"
            "3. **சேவை விதிகள் & முன்னுரிமை:** SLA அல்லது முன்னுரிமை கணக்கீடு குறித்து கேட்கவும்."
        )
    else:
        reply = (
            "Hello! I am your **Nagar360 AI Civic Assistant**.\n\n"
            "How can I assist you today?\n"
            "1. **Track a Ticket:** Enter your complaint code (e.g. `NG-2026-1001` or `MC-2026-0001`)\n"
            "2. **Report Guidance:** Describe a public issue (e.g. 'broken streetlight on North Usman Rd' or 'overflowing garbage bin') to find the responsible department\n"
            "3. **Ask About SLA & Policies:** Inquire about municipal resolution timelines or duplicate consolidation."
        )
    return {'response': reply, 'intent': 'general'}
