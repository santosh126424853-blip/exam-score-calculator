export interface SubjectBlueprint {
  key: string
  nameHi: string
  nameEn: string
  weightage: string
  topicsHi: string[]
  topicsEn: string[]
}

export interface ExamBlueprint {
  id: string
  group: 'Railway' | 'SSC' | 'Banking' | 'Police'
  name: string
  totalQuestions: number
  durationMinutes: number
  positiveMark: number
  negativeMark: number
  caTags: string[]
  subjects: SubjectBlueprint[]
}

export const EXAM_BLUEPRINTS: ExamBlueprint[] = [
  {
    id: 'rrb-ntpc',
    group: 'Railway',
    name: 'RRB NTPC',
    totalQuestions: 100,
    durationMinutes: 90,
    positiveMark: 1,
    negativeMark: 0.33,
    caTags: ['Railway', 'National', 'Science', 'Economy'],
    subjects: [
      {
        key: 'GK',
        nameHi: 'सामान्य जागरूकता (General Awareness)',
        nameEn: 'General Awareness',
        weightage: '40%',
        topicsHi: ['करंट अफेयर्स (Current Affairs)', 'इतिहास एवं राजव्यवस्था (History & Polity)', 'भूगोल (Geography)', 'सामान्य विज्ञान (General Science)'],
        topicsEn: ['Current Events', 'Indian History & Polity', 'Geography', 'General Science & Tech']
      },
      {
        key: 'Maths',
        nameHi: 'गणित (Mathematics)',
        nameEn: 'Mathematics',
        weightage: '30%',
        topicsHi: ['संख्या पद्धति (Number System)', 'प्रतिशत एवं अनुपात (Percentage & Ratio)', 'समय और कार्य (Time & Work)', 'लाभ-हानि (Profit & Loss)', 'क्षेत्रमिति (Mensuration)'],
        topicsEn: ['Number System', 'Percentage & Ratio', 'Time & Work', 'Profit & Loss', 'Mensuration']
      },
      {
        key: 'Reasoning',
        nameHi: 'तर्कशक्ति (Reasoning)',
        nameEn: 'Reasoning',
        weightage: '30%',
        topicsHi: ['सादृश्यता (Analogies)', 'कोडिंग-डिकोडिंग (Coding-Decoding)', 'न्याय निगमन (Syllogism)', 'पहेलियाँ (Puzzles)', 'कथन एवं निष्कर्ष (Statement & Conclusion)'],
        topicsEn: ['Analogies', 'Coding-Decoding', 'Syllogism', 'Puzzles', 'Data Sufficiency']
      }
    ]
  },
  {
    id: 'rrb-group-d',
    group: 'Railway',
    name: 'RRB Group D',
    totalQuestions: 100,
    durationMinutes: 90,
    positiveMark: 1,
    negativeMark: 0.33,
    caTags: ['Railway', 'Science', 'National'],
    subjects: [
      {
        key: 'Science',
        nameHi: 'सामान्य विज्ञान (General Science - 10th NCERT)',
        nameEn: 'General Science (10th Level)',
        weightage: '25%',
        topicsHi: ['भौतिकी (Physics)', 'रसायन विज्ञान (Chemistry)', 'जीव विज्ञान (Life Sciences)'],
        topicsEn: ['Physics', 'Chemistry', 'Life Sciences']
      },
      {
        key: 'Maths',
        nameHi: 'गणित (Mathematics)',
        nameEn: 'Mathematics',
        weightage: '25%',
        topicsHi: ['सरलीकरण (Simplification)', 'प्रतिशत (Percentage)', 'चक्रवृद्धि ब्याज (Compound Interest)', 'त्रिकोणमिति (Trigonometry)'],
        topicsEn: ['Simplification', 'Percentage', 'Compound Interest', 'Trigonometry']
      },
      {
        key: 'Reasoning',
        nameHi: 'तर्कशक्ति (General Intelligence & Reasoning)',
        nameEn: 'General Intelligence & Reasoning',
        weightage: '30%',
        topicsHi: ['श्रृंखला (Series)', 'वेन आरेख (Venn Diagram)', 'दिशा ज्ञान (Direction Sense)', 'रक्त संबंध (Blood Relations)'],
        topicsEn: ['Series', 'Venn Diagram', 'Direction Sense', 'Blood Relations']
      },
      {
        key: 'GK',
        nameHi: 'सामान्य जागरूकता एवं करंट अफेयर्स (GA & CA)',
        nameEn: 'General Awareness & Current Affairs',
        weightage: '20%',
        topicsHi: ['विज्ञान एवं प्रौद्योगिकी (Science & Tech)', 'खेल (Sports)', 'सरकारी योजनाएँ (Govt Schemes)'],
        topicsEn: ['Science & Tech', 'Sports', 'Govt Schemes']
      }
    ]
  },
  {
    id: 'rrb-alp',
    group: 'Railway',
    name: 'RRB ALP (CBT-1)',
    totalQuestions: 75,
    durationMinutes: 60,
    positiveMark: 1,
    negativeMark: 0.33,
    caTags: ['Railway', 'Science', 'National'],
    subjects: [
      {
        key: 'Maths',
        nameHi: 'गणित (Mathematics)',
        nameEn: 'Mathematics',
        weightage: '27%',
        topicsHi: ['BODMAS एवं बीजगणित (Algebra)', 'अनुपात एवं समानुपात (Ratio)', 'समय और दूरी (Time & Distance)'],
        topicsEn: ['BODMAS & Algebra', 'Ratio & Proportion', 'Time & Distance']
      },
      {
        key: 'Reasoning',
        nameHi: 'तर्कशक्ति (Mental Ability)',
        nameEn: 'Mental Ability',
        weightage: '33%',
        topicsHi: ['कोडिंग-डिकोडिंग (Coding-Decoding)', 'न्याय निगमन (Syllogism)', 'गैर-मौखिक तर्क (Non-Verbal Reasoning)'],
        topicsEn: ['Coding-Decoding', 'Syllogism', 'Non-Verbal Reasoning']
      },
      {
        key: 'Science',
        nameHi: 'सामान्य विज्ञान (General Science)',
        nameEn: 'General Science',
        weightage: '27%',
        topicsHi: ['भौतिकी (Physics)', 'रसायन (Chemistry)', 'जीव विज्ञान (Biology)'],
        topicsEn: ['Physics', 'Chemistry', 'Biology']
      },
      {
        key: 'GK',
        nameHi: 'सामान्य जागरूकता (General Awareness)',
        nameEn: 'General Awareness',
        weightage: '13%',
        topicsHi: ['राष्ट्रीय करंट अफेयर्स (National CA)', 'पुरस्कार एवं सम्मान (Awards)'],
        topicsEn: ['National Current Affairs', 'Awards & Honours']
      }
    ]
  },
  {
    id: 'ssc-cgl',
    group: 'SSC',
    name: 'SSC CGL',
    totalQuestions: 100,
    durationMinutes: 60,
    positiveMark: 2,
    negativeMark: 0.5,
    caTags: ['SSC', 'National', 'Economy', 'Awards'],
    subjects: [
      {
        key: 'Maths',
        nameHi: 'मात्रात्मक अभियोग्यता (Quantitative Aptitude)',
        nameEn: 'Quantitative Aptitude',
        weightage: '25%',
        topicsHi: ['ज्यामिति (Geometry)', 'त्रिकोणमिति (Trigonometry)', 'बीजगणित (Algebra)', 'डेटा व्याख्या (Data Interpretation)'],
        topicsEn: ['Geometry', 'Trigonometry', 'Algebra', 'Data Interpretation']
      },
      {
        key: 'Reasoning',
        nameHi: 'सामान्य बुद्धिमत्ता (General Intelligence)',
        nameEn: 'General Intelligence',
        weightage: '25%',
        topicsHi: ['संख्या श्रृंखला (Number Series)', 'दर्पण प्रतिबिंब (Mirror Image)', 'पासा (Dice)', 'कोडिंग (Coding)'],
        topicsEn: ['Number Series', 'Mirror Image', 'Dice', 'Coding']
      },
      {
        key: 'GK',
        nameHi: 'सामान्य जागरूकता (General Awareness)',
        nameEn: 'General Awareness',
        weightage: '25%',
        topicsHi: ['संविधान एवं अनुच्छेद (Polity & Articles)', 'आधुनिक इतिहास (Modern History)', 'स्थैतिक सामान्य ज्ञान (Static GK)', 'करंट अफेयर्स (CA)'],
        topicsEn: ['Polity & Articles', 'Modern History', 'Static GK', 'Current Affairs']
      },
      {
        key: 'English',
        nameHi: 'अंग्रेज़ी समझ (English Comprehension)',
        nameEn: 'English Comprehension',
        weightage: '25%',
        topicsHi: ['क्लोज़ टेस्ट (Cloze Test)', 'समानार्थी/विलोम (Synonyms & Antonyms)', 'वाक्य सुधार (Sentence Improvement)'],
        topicsEn: ['Cloze Test', 'Synonyms & Antonyms', 'Sentence Improvement']
      }
    ]
  },
  {
    id: 'ssc-chsl',
    group: 'SSC',
    name: 'SSC CHSL',
    totalQuestions: 100,
    durationMinutes: 60,
    positiveMark: 2,
    negativeMark: 0.5,
    caTags: ['SSC', 'National', 'Awards'],
    subjects: [
      { key: 'Maths', nameHi: 'गणित (Quantitative Aptitude)', nameEn: 'Quantitative Aptitude', weightage: '25%', topicsHi: ['अंकगणित (Arithmetic)', 'बीजगणित (Algebra)', 'क्षेत्रमिति (Mensuration)'], topicsEn: ['Arithmetic', 'Algebra', 'Mensuration'] },
      { key: 'Reasoning', nameHi: 'तर्कशक्ति (Reasoning)', nameEn: 'Reasoning', weightage: '25%', topicsHi: ['सादृश्यता (Analogy)', 'वर्गीकरण (Classification)', 'श्रृंखला (Series)'], topicsEn: ['Analogy', 'Classification', 'Series'] },
      { key: 'GK', nameHi: 'सामान्य ज्ञान (General Awareness)', nameEn: 'General Awareness', weightage: '25%', topicsHi: ['स्थैतिक सामान्य ज्ञान (Static GK)', 'करंट अफेयर्स (Current Affairs)'], topicsEn: ['Static GK', 'Current Affairs'] },
      { key: 'English', nameHi: 'अंग्रेज़ी (English Language)', nameEn: 'English Language', weightage: '25%', topicsHi: ['त्रुटि पहचान (Error Spotting)', 'शब्दावली (Vocabulary)', 'गद्यांश (Comprehension)'], topicsEn: ['Error Spotting', 'Vocabulary', 'Comprehension'] }
    ]
  },
  {
    id: 'ssc-mts',
    group: 'SSC',
    name: 'SSC MTS',
    totalQuestions: 90,
    durationMinutes: 90,
    positiveMark: 3,
    negativeMark: 1,
    caTags: ['SSC', 'National', 'Culture'],
    subjects: [
      { key: 'Maths', nameHi: 'संख्यात्मक क्षमता (Numerical Ability)', nameEn: 'Numerical Ability', weightage: '22%', topicsHi: ['प्रतिशत (Percentage)', 'औसत (Average)', 'अनुपात (Ratio)'], topicsEn: ['Percentage', 'Average', 'Ratio'] },
      { key: 'Reasoning', nameHi: 'तर्कशक्ति (Reasoning Ability)', nameEn: 'Reasoning Ability', weightage: '22%', topicsHi: ['कोडिंग (Coding)', 'बैठक व्यवस्था (Seating Arrangement)'], topicsEn: ['Coding', 'Seating Arrangement'] },
      { key: 'GK', nameHi: 'सामान्य जागरूकता (General Awareness)', nameEn: 'General Awareness', weightage: '28%', topicsHi: ['कला एवं संस्कृति (Art & Culture)', 'इतिहास (History)', 'करंट अफेयर्स (CA)'], topicsEn: ['Art & Culture', 'History', 'Current Affairs'] },
      { key: 'English', nameHi: 'अंग्रेज़ी भाषा (English Language)', nameEn: 'English Language', weightage: '28%', topicsHi: ['शब्दावली (Vocabulary)', 'व्याकरण (Grammar)'], topicsEn: ['Vocabulary', 'Grammar'] }
    ]
  },
  {
    id: 'ssc-gd',
    group: 'SSC',
    name: 'SSC GD',
    totalQuestions: 80,
    durationMinutes: 60,
    positiveMark: 2,
    negativeMark: 0.25,
    caTags: ['SSC', 'Police', 'National'],
    subjects: [
      { key: 'Reasoning', nameHi: 'तर्कशक्ति (General Intelligence)', nameEn: 'General Intelligence', weightage: '25%', topicsHi: ['श्रृंखला (Series)', 'सादृश्यता (Analogy)', 'आकृति गणना (Figure Counting)'], topicsEn: ['Series', 'Analogy', 'Figure Counting'] },
      { key: 'GK', nameHi: 'सामान्य ज्ञान (General Knowledge)', nameEn: 'General Knowledge', weightage: '25%', topicsHi: ['भारत के पड़ोसी देश (Neighbouring Countries)', 'संविधान (Constitution)', 'खेल (Sports)'], topicsEn: ['Neighbouring Countries', 'Constitution', 'Sports'] },
      { key: 'Maths', nameHi: 'प्रारंभिक गणित (Elementary Maths)', nameEn: 'Elementary Maths', weightage: '25%', topicsHi: ['लाभ-हानि (Profit & Loss)', 'बट्टा (Discount)', 'औसत (Average)'], topicsEn: ['Profit & Loss', 'Discount', 'Average'] },
      { key: 'Hindi', nameHi: 'हिन्दी / अंग्रेज़ी (Hindi / English)', nameEn: 'Hindi / English', weightage: '25%', topicsHi: ['पर्यायवाची एवं विलोम (Synonyms & Antonyms)', 'मुहावरे (Idioms)', 'वाक्य शुद्धि (Sentence Correction)'], topicsEn: ['Synonyms & Antonyms', 'Idioms', 'Sentence Correction'] }
    ]
  },
  {
    id: 'ibps-clerk',
    group: 'Banking',
    name: 'IBPS / SBI Clerk',
    totalQuestions: 100,
    durationMinutes: 60,
    positiveMark: 1,
    negativeMark: 0.25,
    caTags: ['Banking', 'Economy'],
    subjects: [
      { key: 'Maths', nameHi: 'संख्यात्मक अभियोग्यता (Numerical Ability)', nameEn: 'Numerical Ability', weightage: '35%', topicsHi: ['सरलीकरण (Simplification)', 'डेटा व्याख्या (Data Interpretation)', 'द्विघात समीकरण (Quadratic Equations)'], topicsEn: ['Simplification', 'Data Interpretation', 'Quadratic Equations'] },
      { key: 'Reasoning', nameHi: 'तर्कशक्ति (Reasoning Ability)', nameEn: 'Reasoning Ability', weightage: '35%', topicsHi: ['पज़ल एवं सिटिंग अरेंजमेंट (Puzzles & Seating)', 'असमानता (Inequality)', 'सिलोजिज़्म (Syllogism)'], topicsEn: ['Puzzles & Seating', 'Inequality', 'Syllogism'] },
      { key: 'English', nameHi: 'अंग्रेज़ी भाषा (English Language)', nameEn: 'English Language', weightage: '30%', topicsHi: ['रीडिंग कॉम्प्रिहेंशन (Reading Comprehension)', 'पैरा जंबल्स (Para Jumbles)', 'क्लोज़ टेस्ट (Cloze Test)'], topicsEn: ['Reading Comprehension', 'Para Jumbles', 'Cloze Test'] }
    ]
  },
  {
    id: 'ibps-po',
    group: 'Banking',
    name: 'IBPS / SBI PO',
    totalQuestions: 100,
    durationMinutes: 60,
    positiveMark: 1,
    negativeMark: 0.25,
    caTags: ['Banking', 'Economy'],
    subjects: [
      { key: 'Maths', nameHi: 'मात्रात्मक अभियोग्यता (Quantitative Aptitude)', nameEn: 'Quantitative Aptitude', weightage: '35%', topicsHi: ['केसलेट DI (Caselet DI)', 'अंकगणित (Arithmetic)', 'संख्या श्रृंखला (Number Series)'], topicsEn: ['Caselet DI', 'Arithmetic', 'Number Series'] },
      { key: 'Reasoning', nameHi: 'तर्कशक्ति (Reasoning Ability)', nameEn: 'Reasoning Ability', weightage: '35%', topicsHi: ['फ्लोर एवं बॉक्स पज़ल (Floor & Box Puzzles)', 'कोडिंग (Coding)', 'इनपुट-आउटपुट (Input-Output)'], topicsEn: ['Floor & Box Puzzles', 'Coding', 'Input-Output'] },
      { key: 'English', nameHi: 'अंग्रेज़ी भाषा (English Language)', nameEn: 'English Language', weightage: '30%', topicsHi: ['रीडिंग कॉम्प्रिहेंशन (RC)', 'एरर डिटेक्शन (Error Detection)', 'फिलर्स (Fillers)'], topicsEn: ['Reading Comprehension', 'Error Detection', 'Fillers'] }
    ]
  },
  {
    id: 'police-constable',
    group: 'Police',
    name: 'Police Constable / SI',
    totalQuestions: 100,
    durationMinutes: 120,
    positiveMark: 1,
    negativeMark: 0,
    caTags: ['Police', 'National', 'State'],
    subjects: [
      { key: 'GK', nameHi: 'सामान्य ज्ञान एवं तार्किक ज्ञान (GK & Logical)', nameEn: 'General Knowledge & Logical', weightage: '40%', topicsHi: ['राज्य सामान्य ज्ञान (State GK)', 'भारतीय संविधान (Indian Constitution)', 'करंट अफेयर्स (Current Affairs)'], topicsEn: ['State GK', 'Indian Constitution', 'Current Affairs'] },
      { key: 'Reasoning', nameHi: 'मानसिक अभिरुचि एवं तर्कशक्ति (Mental Aptitude)', nameEn: 'Mental Aptitude & Reasoning', weightage: '30%', topicsHi: ['दिशा परीक्षण (Direction Test)', 'रक्त संबंध (Blood Relation)', 'कथन तर्क (Logical Arguments)'], topicsEn: ['Direction Test', 'Blood Relation', 'Logical Arguments'] },
      { key: 'Maths', nameHi: 'अंकगणित एवं विज्ञान (Arithmetic & Science)', nameEn: 'Arithmetic & Science', weightage: '30%', topicsHi: ['अनुपात (Ratio)', 'प्रतिशत (Percentage)', 'दैनिक विज्ञान (Everyday Science)'], topicsEn: ['Ratio', 'Percentage', 'Everyday Science'] }
    ]
  }
]

const CUSTOM_BLUEPRINTS_KEY = 'eg_custom_exam_blueprints_v1'

export function getAllExamBlueprints(): ExamBlueprint[] {
  try {
    const custom: ExamBlueprint[] = JSON.parse(localStorage.getItem(CUSTOM_BLUEPRINTS_KEY) || '[]')
    return [...EXAM_BLUEPRINTS, ...custom]
  } catch {
    return EXAM_BLUEPRINTS
  }
}

export function saveCustomExamBlueprint(bp: ExamBlueprint) {
  try {
    const custom: ExamBlueprint[] = JSON.parse(localStorage.getItem(CUSTOM_BLUEPRINTS_KEY) || '[]')
    const filtered = custom.filter(item => item.id !== bp.id)
    localStorage.setItem(CUSTOM_BLUEPRINTS_KEY, JSON.stringify([bp, ...filtered]))
  } catch {}
}
