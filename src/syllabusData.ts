import type { ExamGroup, PracticeSubject } from './contentData'

export interface SyllabusSection {
  subject: PracticeSubject
  weightage: number
  topicsHi: string[]
  topicsEn: string[]
}

export interface ExamBlueprint {
  examName: string
  group: ExamGroup
  officialSite: string
  totalQuestions: number
  durationMinutes: number
  positiveMarks: number
  negativeMarks: number
  sections: SyllabusSection[]
}

export const EXAM_BLUEPRINTS: Record<string, ExamBlueprint> = {
  'RRB NTPC': {
    examName: 'RRB NTPC',
    group: 'Railway',
    officialSite: 'https://www.rrbcdg.gov.in/',
    totalQuestions: 100,
    durationMinutes: 90,
    positiveMarks: 1,
    negativeMarks: 0.33,
    sections: [
      { subject: 'General Knowledge', weightage: 40, topicsEn: ['Current Events', 'Indian History & Polity', 'Geography', 'General Science & Tech'], topicsHi: ['करंट अफेयर्स', 'भारतीय इतिहास व राजव्यवस्था', 'भूगोल', 'सामान्य विज्ञान व तकनीक'] },
      { subject: 'Mathematics', weightage: 30, topicsEn: ['Number System', 'Percentage & Ratio', 'Time & Work', 'Profit & Loss', 'Mensuration'], topicsHi: ['संख्या पद्धति', 'प्रतिशत व अनुपात', 'समय और कार्य', 'लाभ-हानि', 'क्षेत्रमिति'] },
      { subject: 'Reasoning', weightage: 30, topicsEn: ['Analogies', 'Coding-Decoding', 'Syllogism', 'Puzzles & Seating', 'Data Sufficiency'], topicsHi: ['सादृश्यता', 'कोडिंग-डिकोडिंग', 'न्याय निगमन', 'पहेलियाँ व बैठक व्यवस्था', 'डेटा पर्याप्तता'] }
    ]
  },
  'RRB Group D': {
    examName: 'RRB Group D',
    group: 'Railway',
    officialSite: 'https://www.rrbcdg.gov.in/',
    totalQuestions: 100,
    durationMinutes: 90,
    positiveMarks: 1,
    negativeMarks: 0.33,
    sections: [
      { subject: 'General Science', weightage: 25, topicsEn: ['Physics (Class 10)', 'Chemistry', 'Life Sciences'], topicsHi: ['भौतिक विज्ञान (कक्षा 10)', 'रसायन विज्ञान', 'जीव विज्ञान'] },
      { subject: 'Mathematics', weightage: 25, topicsEn: ['Simplification', 'Ratio & Proportion', 'Percentage', 'Trigonometry'], topicsHi: ['सरलीकरण', 'अनुपात व समानुपात', 'प्रतिशत', 'त्रिकोणमिति'] },
      { subject: 'Reasoning', weightage: 30, topicsEn: ['Series', 'Blood Relations', 'Venn Diagrams', 'Statement & Conclusion'], topicsHi: ['श्रृंखला', 'रक्त संबंध', 'वेन आरेख', 'कथन व निष्कर्ष'] },
      { subject: 'General Knowledge', weightage: 20, topicsEn: ['Current Affairs', 'Sports', 'Culture & Economy'], topicsHi: ['करंट अफेयर्स', 'खेल', 'संस्कृति व अर्थव्यवस्था'] }
    ]
  },
  'SSC CGL': {
    examName: 'SSC CGL',
    group: 'SSC',
    officialSite: 'https://ssc.gov.in/',
    totalQuestions: 100,
    durationMinutes: 60,
    positiveMarks: 2,
    negativeMarks: 0.5,
    sections: [
      { subject: 'Reasoning', weightage: 25, topicsEn: ['Semantic Analogy', 'Number Series', 'Coding-Decoding', 'Mirror Image'], topicsHi: ['शब्द सादृश्यता', 'संख्या श्रृंखला', 'कोडिंग-डिकोडिंग', 'दर्पण प्रतिबिंब'] },
      { subject: 'General Knowledge', weightage: 25, topicsEn: ['Static GK', 'Current Affairs', 'History & Polity', 'Economy'], topicsHi: ['स्टैटिक जीके', 'करंट अफेयर्स', 'इतिहास व संविधान', 'अर्थव्यवस्था'] },
      { subject: 'Mathematics', weightage: 25, topicsEn: ['Algebra', 'Geometry', 'Trigonometry', 'DI & Arithmetic'], topicsHi: ['बीजगणित', 'ज्यामिति', 'त्रिकोणमिति', 'डीआई व अंकगणित'] },
      { subject: 'English', weightage: 25, topicsEn: ['Reading Comprehension', 'Cloze Test', 'Error Spotting', 'Vocabulary'], topicsHi: ['अपठित गद्यांश', 'क्लोज़ टेस्ट', 'त्रुटि पहचान', 'शब्दावली'] }
    ]
  },
  'IBPS PO': {
    examName: 'IBPS PO',
    group: 'Banking',
    officialSite: 'https://www.ibps.in/',
    totalQuestions: 100,
    durationMinutes: 60,
    positiveMarks: 1,
    negativeMarks: 0.25,
    sections: [
      { subject: 'English', weightage: 30, topicsEn: ['Reading Comprehension', 'Para Jumbles', 'Fillers'], topicsHi: ['रीडिंग कॉम्प्रिहेंशन', 'पैरा जंबल्स', 'फिलर्स'] },
      { subject: 'Mathematics', weightage: 35, topicsEn: ['Data Interpretation', 'Quadratic Equations', 'Arithmetic'], topicsHi: ['डेटा इंटरप्रिटेशन', 'द्विघात समीकरण', 'अंकगणित'] },
      { subject: 'Reasoning', weightage: 35, topicsEn: ['Seating Arrangement', 'Floor Puzzles', 'Inequality', 'Syllogism'], topicsHi: ['बैठक व्यवस्था', 'फ्लोर पज़ल', 'असमानता', 'न्याय निगमन'] }
    ]
  }
}

export function getExamBlueprint(examName: string, group: ExamGroup): ExamBlueprint {
  if (EXAM_BLUEPRINTS[examName]) return EXAM_BLUEPRINTS[examName]
  const siteMap: Record<ExamGroup, string> = {
    SSC: 'https://ssc.gov.in/',
    Railway: 'https://www.rrbcdg.gov.in/',
    Banking: 'https://www.ibps.in/',
    Police: 'https://esb.mp.gov.in/',
    State: 'https://mppsc.mp.gov.in/'
  }
  return {
    examName,
    group,
    officialSite: siteMap[group] || 'https://ssc.gov.in/',
    totalQuestions: 100,
    durationMinutes: 60,
    positiveMarks: 1,
    negativeMarks: 0.25,
    sections: [
      { subject: 'General Knowledge', weightage: 30, topicsEn: ['National & State Current Affairs', 'Polity & History', 'Geography'], topicsHi: ['राष्ट्रीय व राज्य करंट अफेयर्स', 'संविधान व इतिहास', 'भूगोल'] },
      { subject: 'Mathematics', weightage: 25, topicsEn: ['Arithmetic', 'Percentage & Ratio', 'Mensuration'], topicsHi: ['अंकगणित', 'प्रतिशत व अनुपात', 'क्षेत्रमिति'] },
      { subject: 'Reasoning', weightage: 25, topicsEn: ['Verbal & Non-Verbal Reasoning', 'Series & Coding'], topicsHi: ['शाब्दिक व अशाब्दिक तर्कशक्ति', 'श्रृंखला व कोडिंग'] },
      { subject: 'General Science', weightage: 20, topicsEn: ['Everyday Science', 'Computer Basics'], topicsHi: ['दैनिक विज्ञान', 'कंप्यूटर सामान्य ज्ञान'] }
    ]
  }
}
