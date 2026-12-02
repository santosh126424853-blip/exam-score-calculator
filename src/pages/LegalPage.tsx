import React from 'react'

interface LegalPageProps {
  hi: boolean
  doc: 'terms' | 'privacy'
  onBack: () => void
}

export const LegalPage: React.FC<LegalPageProps> = ({ hi, doc, onBack }) => {
  return (
    <div className="eg-container" style={{ maxWidth: 860 }}>
      <div className="eg-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span className="eg-badge">LEGAL & RIGHTS POLICY</span>
          <button type="button" className="eg-btn-outline" onClick={onBack}>
            {hi ? '← वापस जाएं' : '← Back'}
          </button>
        </div>

        {doc === 'terms' ? (
          <div style={{ lineHeight: 1.7, fontSize: '0.94rem' }}>
            <h2 style={{ marginTop: 0 }}>{hi ? 'नियम एवं शर्तें तथा पेपर अधिकार (Terms & Rights)' : 'Terms & Conditions and Content Rights'}</h2>
            <p><strong>{hi ? 'प्रभावी तिथि: दिसंबर 2026' : 'Effective Date: December 2026'}</strong></p>
            <h3>{hi ? '1. सेवा का उद्देश्य' : '1. Purpose of Service'}</h3>
            <p>{hi ? 'ExamGati एक स्वतंत्र परीक्षा तैयारी और स्कोर विश्लेषण प्लेटफॉर्म है। यह किसी सरकारी भर्ती बोर्ड (RRB, SSC, IBPS आदि) की आधिकारिक वेबसाइट नहीं है। विवाद की स्थिति में संबंधित बोर्ड की आधिकारिक Answer Key ही अंतिम मानी जाएगी।' : 'ExamGati is an independent exam preparation and score analysis platform. It is not affiliated with any government recruitment board (RRB, SSC, IBPS, etc.). Official board keys remain final.'}</p>
            <h3>{hi ? '2. पेपर अपलोड, कॉपीराइट और साझा करने के अधिकार (Rights)' : '2. Paper Uploads, Copyright & Sharing Rights'}</h3>
            <p>{hi ? 'Score Calculator में PDF या URL अपलोड करते समय उपयोगकर्ता यह पुष्टि करता है कि उसे यह सामग्री साझा करने का अधिकार है। सिस्टम केवल अनाम (anonymized) प्रश्न, विकल्प और सही उत्तर निकालता है—किसी भी उम्मीदवार का नाम, रोल नंबर या फोटो सेव नहीं किया जाता।' : 'When uploading a PDF or URL in Score Calculator, the user attests they have permission to share the material. Only anonymized question text, options, and answer keys are extracted—candidate name, roll number, and photo are never stored.'}</p>
            <h3>{hi ? '3. लॉगिन और मॉक टेस्ट एक्सेस' : '3. Account Access & Mock Tests'}</h3>
            <p>{hi ? 'स्कोर कैलकुलेटर सभी के लिए निःशुल्क उपलब्ध है। लाइव मॉक टेस्ट, PYQ लाइब्रेरी और प्रगति सेव करने के लिए Google या सत्यापित मोबाइल OTP से लॉगिन आवश्यक है।' : 'The Score Calculator is free for all visitors. Accessing live Mock Tests, PYQ Library, and cloud progress requires signing in via Google or verified mobile OTP.'}</p>
          </div>
        ) : (
          <div style={{ lineHeight: 1.7, fontSize: '0.94rem' }}>
            <h2 style={{ marginTop: 0 }}>{hi ? 'गोपनीयता नीति (Privacy Policy)' : 'Privacy Policy'}</h2>
            <p><strong>{hi ? 'प्रभावी तिथि: दिसंबर 2026' : 'Effective Date: December 2026'}</strong></p>
            <h3>{hi ? '1. ब्राउज़र में प्रोसेसिंग और शून्य व्यक्तिगत डेटा' : '1. In-Browser Processing & Zero Candidate PII'}</h3>
            <p>{hi ? 'आपकी PDF फाइलें सीधे आपके ब्राउज़र में पढ़ी जाती हैं। हम उम्मीदवार का नाम, रोल नंबर, जन्मतिथि, फोटो या व्यक्तिगत रिस्पॉन्स शीट सर्वर पर संग्रहीत नहीं करते।' : 'Your PDF files are parsed locally in your browser. We do not store candidate names, roll numbers, dates of birth, photographs, or personal response sheets on our servers.'}</p>
            <h3>{hi ? '2. खाता डेटा और सुरक्षा' : '2. Account Data & Security'}</h3>
            <p>{hi ? 'लॉगिन करने पर केवल आपका सत्यापित ईमेल या मोबाइल नंबर और आपके मॉक टेस्ट स्कोर सुरक्षित रखे जाते हैं। आपका डेटा किसी विज्ञापनदाता को नहीं बेचा जाता।' : 'When signed in, only your verified email or phone number and your test scores are stored in D1 to track your progress. Your personal data is never sold to third parties.'}</p>
          </div>
        )}
      </div>
    </div>
  )
}
