export type ExamGroup = 'SSC' | 'Railway' | 'Banking' | 'Police' | 'State'
export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export type PracticeSubject = 'Mathematics' | 'Reasoning' | 'General Knowledge' | 'General Science' | 'English' | 'Computer'

export interface PracticeQuestion {
  id: string
  groups: ExamGroup[]
  state?: string
  subject: PracticeSubject
  topic: string
  difficulty: Difficulty
  questionHi: string
  questionEn: string
  optionsHi: Record<'A' | 'B' | 'C' | 'D', string>
  optionsEn: Record<'A' | 'B' | 'C' | 'D', string>
  correct: 'A' | 'B' | 'C' | 'D'
  explanationHi: string
  explanationEn: string
  sourceType: 'original-practice'
}

export interface OneLiner {
  id: string
  subject: string
  topic: string
  questionHi: string
  answerHi: string
  questionEn: string
  answerEn: string
}

export const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Puducherry', 'Chandigarh'
]

export const EXAM_GROUPS: Array<{ id: ExamGroup; titleHi: string; titleEn: string; exams: string[] }> = [
  { id: 'SSC', titleHi: 'SSC परीक्षाएँ', titleEn: 'SSC Exams', exams: ['SSC CGL', 'SSC CHSL', 'SSC MTS', 'SSC GD', 'SSC CPO'] },
  { id: 'Railway', titleHi: 'रेलवे परीक्षाएँ', titleEn: 'Railway Exams', exams: ['RRB NTPC', 'RRB Group D', 'RRB ALP', 'RRB Technician', 'RRB JE'] },
  { id: 'Banking', titleHi: 'बैंकिंग परीक्षाएँ', titleEn: 'Banking Exams', exams: ['IBPS PO', 'IBPS Clerk', 'SBI PO', 'SBI Clerk', 'IBPS RRB'] },
  { id: 'Police', titleHi: 'पुलिस परीक्षाएँ', titleEn: 'Police Exams', exams: ['Police Constable', 'Police Sub Inspector', 'State Police Recruitment'] },
  { id: 'State', titleHi: 'राज्य स्तरीय परीक्षाएँ', titleEn: 'State Exams', exams: [] }
]

export const STATE_EXAMS: Record<string, string[]> = {
  'Madhya Pradesh': ['MPPSC State Service', 'MPESB Group 2', 'MPESB Group 4', 'MP Police Constable', 'MP Patwari'],
  Rajasthan: ['RPSC RAS', 'RSSB CET', 'Rajasthan Police', 'Rajasthan Patwari'],
  'Uttar Pradesh': ['UPPSC PCS', 'UPSSSC PET', 'UP Police Constable', 'UP Lekhpal'],
  Bihar: ['BPSC CCE', 'BSSC CGL', 'Bihar Police Constable', 'Bihar SI'],
  Maharashtra: ['MPSC State Service', 'MPSC Group B', 'Maharashtra Police Bharti'],
  Gujarat: ['GPSC Class 1-2', 'GSSSB CCE', 'Gujarat Police'],
  Haryana: ['HPSC HCS', 'HSSC CET', 'Haryana Police'],
  'West Bengal': ['WBPSC WBCS', 'WBPSC Clerkship', 'West Bengal Police'],
  'Andhra Pradesh': ['APPSC Group 1', 'APPSC Group 2', 'AP Police'],
  Telangana: ['TSPSC Group 1', 'TSPSC Group 2', 'Telangana Police'],
  'Tamil Nadu': ['TNPSC Group 1', 'TNPSC Group 2', 'TNUSRB Police'],
  Karnataka: ['KPSC Group A/B', 'KPSC Group C', 'Karnataka Police'],
  Kerala: ['Kerala PSC Degree Level', 'Kerala Police'],
  Odisha: ['OPSC OCS', 'OSSC CGL', 'Odisha Police'],
  Jharkhand: ['JPSC Combined', 'JSSC CGL', 'Jharkhand Police'],
  Chhattisgarh: ['CGPSC State Service', 'CG Vyapam', 'Chhattisgarh Police']
}

// These are original starter practice questions, not copied previous-year papers.
export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'math-001', groups: ['SSC', 'Railway', 'Police', 'State'], subject: 'Mathematics', topic: 'Percentage', difficulty: 'Easy',
    questionHi: '240 का 25% कितना होगा?', questionEn: 'What is 25% of 240?',
    optionsHi: { A: '40', B: '50', C: '60', D: '80' }, optionsEn: { A: '40', B: '50', C: '60', D: '80' }, correct: 'C',
    explanationHi: '25% = 1/4; इसलिए 240 ÷ 4 = 60।', explanationEn: '25% is one-fourth, so 240 ÷ 4 = 60.', sourceType: 'original-practice'
  },
  {
    id: 'math-002', groups: ['SSC', 'Railway', 'Banking', 'Police', 'State'], subject: 'Mathematics', topic: 'Ratio', difficulty: 'Medium',
    questionHi: 'दो संख्याओं का अनुपात 3:5 है और उनका योग 64 है। छोटी संख्या क्या है?', questionEn: 'Two numbers are in the ratio 3:5 and their sum is 64. What is the smaller number?',
    optionsHi: { A: '18', B: '24', C: '32', D: '40' }, optionsEn: { A: '18', B: '24', C: '32', D: '40' }, correct: 'B',
    explanationHi: 'कुल भाग 3+5=8। एक भाग 64÷8=8; छोटी संख्या 3×8=24।', explanationEn: 'Total parts are 8. One part is 64÷8=8; smaller number is 3×8=24.', sourceType: 'original-practice'
  },
  {
    id: 'math-003', groups: ['SSC', 'Railway', 'Banking', 'State'], subject: 'Mathematics', topic: 'Simple Interest', difficulty: 'Easy',
    questionHi: '₹2,000 पर 5% वार्षिक साधारण ब्याज की दर से 2 वर्ष का ब्याज कितना होगा?', questionEn: 'What is the simple interest on ₹2,000 at 5% per year for 2 years?',
    optionsHi: { A: '₹100', B: '₹150', C: '₹200', D: '₹250' }, optionsEn: { A: '₹100', B: '₹150', C: '₹200', D: '₹250' }, correct: 'C',
    explanationHi: 'SI = P×R×T/100 = 2000×5×2/100 = ₹200।', explanationEn: 'SI = P×R×T/100 = 2000×5×2/100 = ₹200.', sourceType: 'original-practice'
  },
  {
    id: 'reason-001', groups: ['SSC', 'Railway', 'Banking', 'Police', 'State'], subject: 'Reasoning', topic: 'Number Series', difficulty: 'Easy',
    questionHi: 'श्रृंखला पूरी करें: 2, 6, 12, 20, 30, __?', questionEn: 'Complete the series: 2, 6, 12, 20, 30, __?',
    optionsHi: { A: '36', B: '40', C: '42', D: '44' }, optionsEn: { A: '36', B: '40', C: '42', D: '44' }, correct: 'C',
    explanationHi: 'अंतर 4, 6, 8, 10 हैं। अगला अंतर 12 होगा; 30+12=42।', explanationEn: 'The differences are 4, 6, 8, 10. The next difference is 12; 30+12=42.', sourceType: 'original-practice'
  },
  {
    id: 'reason-002', groups: ['SSC', 'Railway', 'Banking', 'Police', 'State'], subject: 'Reasoning', topic: 'Analogy', difficulty: 'Easy',
    questionHi: 'पुस्तक : पढ़ना :: भोजन : ?', questionEn: 'Book : Read :: Food : ?',
    optionsHi: { A: 'पकाना', B: 'खाना', C: 'खरीदना', D: 'परोसना' }, optionsEn: { A: 'Cook', B: 'Eat', C: 'Buy', D: 'Serve' }, correct: 'B',
    explanationHi: 'पुस्तक का उपयोग पढ़ने के लिए और भोजन का उपयोग खाने के लिए होता है।', explanationEn: 'A book is read; food is eaten.', sourceType: 'original-practice'
  },
  {
    id: 'reason-003', groups: ['SSC', 'Railway', 'Banking', 'Police', 'State'], subject: 'Reasoning', topic: 'Direction', difficulty: 'Medium',
    questionHi: 'एक व्यक्ति उत्तर की ओर 5 km चलता है, फिर दाएँ मुड़कर 3 km चलता है। वह प्रारंभिक बिंदु से किस दिशा में है?', questionEn: 'A person walks 5 km north, then turns right and walks 3 km. In which direction is the person from the starting point?',
    optionsHi: { A: 'उत्तर-पूर्व', B: 'उत्तर-पश्चिम', C: 'दक्षिण-पूर्व', D: 'दक्षिण-पश्चिम' }, optionsEn: { A: 'North-East', B: 'North-West', C: 'South-East', D: 'South-West' }, correct: 'A',
    explanationHi: 'उत्तर की ओर जाने के बाद दायाँ मोड़ पूर्व होता है। अंतिम स्थिति उत्तर-पूर्व में है।', explanationEn: 'After facing north, a right turn is east. The final position is north-east of the start.', sourceType: 'original-practice'
  },
  {
    id: 'gk-001', groups: ['SSC', 'Railway', 'Police', 'State'], subject: 'General Knowledge', topic: 'Indian Constitution', difficulty: 'Easy',
    questionHi: 'भारत का संविधान कब लागू हुआ?', questionEn: 'When did the Constitution of India come into force?',
    optionsHi: { A: '15 अगस्त 1947', B: '26 जनवरी 1950', C: '26 नवंबर 1949', D: '2 अक्टूबर 1950' }, optionsEn: { A: '15 August 1947', B: '26 January 1950', C: '26 November 1949', D: '2 October 1950' }, correct: 'B',
    explanationHi: 'भारत का संविधान 26 जनवरी 1950 को लागू हुआ। 26 नवंबर 1949 को इसे अंगीकृत किया गया था।', explanationEn: 'The Constitution came into force on 26 January 1950 and was adopted on 26 November 1949.', sourceType: 'original-practice'
  },
  {
    id: 'science-001', groups: ['SSC', 'Railway', 'Police', 'State'], subject: 'General Science', topic: 'Human Biology', difficulty: 'Easy',
    questionHi: 'विटामिन C की कमी से कौन-सा रोग होता है?', questionEn: 'Which disease is caused by vitamin C deficiency?',
    optionsHi: { A: 'रिकेट्स', B: 'स्कर्वी', C: 'बेरी-बेरी', D: 'रतौंधी' }, optionsEn: { A: 'Rickets', B: 'Scurvy', C: 'Beriberi', D: 'Night blindness' }, correct: 'B',
    explanationHi: 'विटामिन C की कमी से स्कर्वी हो सकता है।', explanationEn: 'Vitamin C deficiency can cause scurvy.', sourceType: 'original-practice'
  },
  {
    id: 'science-002', groups: ['SSC', 'Railway', 'Police', 'State'], subject: 'General Science', topic: 'Physics', difficulty: 'Easy',
    questionHi: 'बल की SI इकाई क्या है?', questionEn: 'What is the SI unit of force?',
    optionsHi: { A: 'जूल', B: 'वाट', C: 'न्यूटन', D: 'पास्कल' }, optionsEn: { A: 'Joule', B: 'Watt', C: 'Newton', D: 'Pascal' }, correct: 'C',
    explanationHi: 'बल की SI इकाई न्यूटन (N) है।', explanationEn: 'The SI unit of force is the newton (N).', sourceType: 'original-practice'
  },
  {
    id: 'computer-001', groups: ['SSC', 'Railway', 'Banking', 'Police', 'State'], subject: 'Computer', topic: 'Number System', difficulty: 'Easy',
    questionHi: 'बाइनरी संख्या 1010 का दशमलव मान क्या है?', questionEn: 'What is the decimal value of binary number 1010?',
    optionsHi: { A: '8', B: '9', C: '10', D: '12' }, optionsEn: { A: '8', B: '9', C: '10', D: '12' }, correct: 'C',
    explanationHi: '1010₂ = 1×8 + 0×4 + 1×2 + 0×1 = 10।', explanationEn: '1010₂ = 1×8 + 0×4 + 1×2 + 0×1 = 10.', sourceType: 'original-practice'
  },
  {
    id: 'english-001', groups: ['SSC', 'Banking', 'State'], subject: 'English', topic: 'Vocabulary', difficulty: 'Easy',
    questionHi: 'Choose the word closest in meaning to “Rapid”.', questionEn: 'Choose the word closest in meaning to “Rapid”.',
    optionsHi: { A: 'Slow', B: 'Quick', C: 'Weak', D: 'Late' }, optionsEn: { A: 'Slow', B: 'Quick', C: 'Weak', D: 'Late' }, correct: 'B',
    explanationHi: 'Rapid का अर्थ तेज या quick होता है।', explanationEn: 'Rapid means fast or quick.', sourceType: 'original-practice'
  },
  {
    id: 'bank-001', groups: ['Banking'], subject: 'General Knowledge', topic: 'Banking Awareness', difficulty: 'Medium',
    questionHi: 'भारत में भारतीय रिज़र्व बैंक ने कार्य कब शुरू किया?', questionEn: 'When did the Reserve Bank of India commence operations?',
    optionsHi: { A: '1 April 1935', B: '1 January 1949', C: '15 August 1947', D: '26 January 1950' }, optionsEn: { A: '1 April 1935', B: '1 January 1949', C: '15 August 1947', D: '26 January 1950' }, correct: 'A',
    explanationHi: 'भारतीय रिज़र्व बैंक ने 1 अप्रैल 1935 को कार्य शुरू किया।', explanationEn: 'The Reserve Bank of India commenced operations on 1 April 1935.', sourceType: 'original-practice'
  }
]

export const ONE_LINERS: OneLiner[] = [
  { id: 'ol-1', subject: 'General Knowledge', topic: 'Constitution', questionHi: 'भारतीय संविधान कब लागू हुआ?', answerHi: '26 जनवरी 1950।', questionEn: 'When did the Constitution of India come into force?', answerEn: '26 January 1950.' },
  { id: 'ol-2', subject: 'General Science', topic: 'Physics', questionHi: 'बल की SI इकाई क्या है?', answerHi: 'न्यूटन (N)।', questionEn: 'What is the SI unit of force?', answerEn: 'Newton (N).' },
  { id: 'ol-3', subject: 'General Science', topic: 'Biology', questionHi: 'विटामिन C की कमी से कौन-सा रोग होता है?', answerHi: 'स्कर्वी।', questionEn: 'Which disease is caused by vitamin C deficiency?', answerEn: 'Scurvy.' },
  { id: 'ol-4', subject: 'Computer', topic: 'Number System', questionHi: 'बाइनरी संख्या प्रणाली का आधार क्या है?', answerHi: '2।', questionEn: 'What is the base of the binary number system?', answerEn: '2.' },
  { id: 'ol-5', subject: 'Mathematics', topic: 'Percentage', questionHi: '25% को भिन्न में कैसे लिखेंगे?', answerHi: '1/4।', questionEn: 'How is 25% written as a fraction?', answerEn: '1/4.' },
  { id: 'ol-6', subject: 'Railway P-Way', topic: 'Permanent Way', questionHi: 'रेलवे ट्रैक में Ballast का एक मुख्य कार्य क्या है?', answerHi: 'स्लीपर के नीचे भार को वितरित करना और ट्रैक को स्थिरता देना।', questionEn: 'What is one key function of railway track ballast?', answerEn: 'To distribute sleeper loads and provide track stability.' },
  { id: 'ol-7', subject: 'Reasoning', topic: 'Series', questionHi: 'श्रृंखला 2, 6, 12, 20 में अगले अंतर का मान क्या होगा?', answerHi: '10 के बाद अगला अंतर 12 होगा।', questionEn: 'What is the next difference in 2, 6, 12, 20?', answerEn: 'The differences are 4, 6, 8; the next is 10.' },
  { id: 'ol-8', subject: 'Banking', topic: 'RBI', questionHi: 'भारतीय रिज़र्व बैंक ने कार्य कब शुरू किया?', answerHi: '1 अप्रैल 1935।', questionEn: 'When did RBI commence operations?', answerEn: '1 April 1935.' }
]

export const CURRENT_AFFAIRS_SOURCE_LINKS = [
  { name: 'Press Information Bureau (PIB)', url: 'https://pib.gov.in/' },
  { name: 'Reserve Bank of India', url: 'https://www.rbi.org.in/' },
  { name: 'ISRO', url: 'https://www.isro.gov.in/' },
  { name: 'Election Commission of India', url: 'https://www.eci.gov.in/' },
  { name: 'Ministry of Education', url: 'https://www.education.gov.in/' },
  { name: 'The Times of India (news discovery)', url: 'https://timesofindia.indiatimes.com/' },
  { name: 'Dainik Bhaskar (news discovery)', url: 'https://www.bhaskar.com/' }
]

export const SUBJECTS: PracticeSubject[] = [
  'Mathematics', 'Reasoning', 'General Knowledge', 'General Science', 'English', 'Computer'
]
