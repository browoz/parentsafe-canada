/**
 * Humanized emergency instructions in English, Punjabi (Gurmukhi), and Hindi (Devanagari).
 * Designed for calm, instant readability by visiting parents and Canadian paramedics.
 */
export const LANG_MODES = [
  { id: "en-pa", label: "EN + ਪੰਜਾਬੀ" },
  { id: "en-hi", label: "EN + हिन्दी" },
  { id: "all", label: "EN + ਪੰਜਾਬੀ + हिन्दी" },
  { id: "en", label: "English only" },
];

export const CARD_COPY = {
  en: {
    badge: "IN CASE OF EMERGENCY • CANADA",
    subBadge: "VISITING PARENT EMERGENCY PASS",
    emergencyBanner: "Life-threatening emergency: Dial 911 immediately",
    showNurse: "Please show this card to hospital staff or paramedics",
    parentLabel: "Visitor Name",
    contactLabel: "Canadian Family Contact",
    backupLabel: "Backup Contact",
    addressLabel: "Staying At (Canada Address)",
    hospitalLabel: "Nearest Hospital",
    insuranceLabel: "24/7 Travel Medical Assistance",
    policyLabel: "Policy #",
    expiryLabel: "Valid Until",
    stepsTitle: "What to do in a medical emergency",
    steps: [
      "1. For chest pain, breathing trouble, or severe injury: call 911 right away.",
      "2. Call your Canadian family contact shown on the front of this card.",
      "3. Call the 24/7 insurer hotline before clinic visits or within 24h of hospital admission.",
    ],
  },
  pa: {
    title: "ਐਮਰਜੈਂਸੀ ਸਹਾਇਤਾ ਕਾਰਡ (ਕੈਨੇਡਾ)",
    showNurse: "ਕਿਰਪਾ ਕਰਕੇ ਇਹ ਕਾਰਡ ਹਸਪਤਾਲ ਜਾਂ ਪੈਰਾਮੈਡਿਕ ਨੂੰ ਦਿਖਾਓ",
    dial911: "ਗੰਭੀਰ ਐਮਰਜੈਂਸੀ (ਛਾਤੀ ਦਰਦ, ਸਾਹ ਦੀ ਤਕਲੀਫ਼): ਤੁਰੰਤ 911 ਡਾਇਲ ਕਰੋ",
    callFamily: "ਕੈਨੇਡਾ ਵਿੱਚ ਪਰਿਵਾਰ ਨੂੰ ਫ਼ੋਨ ਕਰੋ",
    callInsurer: "ਹਸਪਤਾਲ ਦਾਖਲ ਹੋਣ ਤੋਂ ਪਹਿਲਾਂ 24/7 ਬੀਮਾ ਹੈਲਪਲਾਈਨ ਤੇ ਕਾਲ ਕਰੋ",
    addressNote: "ਕੈਨੇਡਾ ਦਾ ਪਤਾ",
  },
  hi: {
    title: "आपातकालीन सहायता कार्ड (कनाडा)",
    showNurse: "कृपया यह कार्ड अस्पताल स्टाफ़ या पैरामेडिक को दिखाएँ",
    dial911: "गंभीर आपातकाल (सीने में दर्द, सांस की तकलीफ़): तुरंत 911 डायल करें",
    callFamily: "कनाडा में परिवार को फ़ोन करें",
    callInsurer: "अस्पताल में भर्ती होने से पहले 24/7 बीमा हेल्पलाइन पर कॉल करें",
    addressNote: "कनाडा का पता",
  },
};

export const SAMPLE_FAMILY = {
  langMode: "en-pa",
  parentName: "Gurmeet Kaur Gill",
  contactName: "Harpreet Gill (Son)",
  contactPhone: "(249) 555-0148",
  backupContact: "Simran Gill — (249) 555-0192",
  canadaAddress: "214 Georgian Dr, Barrie, ON L4M 3X8",
  nearestHospital: "Royal Victoria Regional Health Centre (Barrie)",
  insurerId: "rimi",
  policyNumber: "SV-2026-849201",
  expiryDate: "2027-12-20",
};

export const EMPTY_FAMILY = {
  langMode: "en-pa",
  parentName: "",
  contactName: "",
  contactPhone: "",
  backupContact: "",
  canadaAddress: "",
  nearestHospital: "",
  insurerId: "rimi",
  policyNumber: "",
  expiryDate: "",
};
