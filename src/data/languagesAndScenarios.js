export const SPOKEN_LANGUAGES = [
  { code: "te-IN", uiCode: "te", label: "Telugu", native: "తెలుగు", greeting: "నమస్కారం" },
  { code: "hi-IN", uiCode: "hi", label: "Hindi", native: "हिन्दी", greeting: "नमस्ते" },
  { code: "en-IN", uiCode: "en", label: "English", native: "English", greeting: "Hello" },
  { code: "ta-IN", uiCode: "ta", label: "Tamil", native: "தமிழ்", greeting: "வணக்கம்" },
  { code: "kn-IN", uiCode: "kn", label: "Kannada", native: "ಕನ್ನಡ", greeting: "ನಮಸ್ಕಾರ" },
  { code: "ml-IN", uiCode: "ml", label: "Malayalam", native: "മലയാളം", greeting: "നമസ്കാരം" },
  { code: "mr-IN", uiCode: "mr", label: "Marathi", native: "मराठी", greeting: "नमस्कार" },
  { code: "bn-IN", uiCode: "bn", label: "Bengali", native: "বাংলা", greeting: "নমস্কার" }
];

// Quick-reply starter phrases in the sender's language (translated via backend MT when sent)
export const QUICK_REPLY_TEXTS = {
  partnerAtGate: {
    "en-IN": "Hello! I have arrived at the main gate with your order. Where should I deliver it?",
    "hi-IN": "नमस्ते! मैं आपका ऑर्डर लेकर मेन गेट पर पहुँच गया हूँ। मुझे कहाँ डिलीवर करना है?",
    "te-IN": "నమస్కారం! నేను మీ ఆర్డర్‌తో మెయిన్ గేట్ వద్దకు వచ్చాను. ఎక్కడ డెలివరీ చేయాలి?",
    "ta-IN": "வணக்கம்! உங்கள் ஆர்டருடன் பிரதான கேட்டுக்கு வந்துவிட்டேன். எங்கே கொடுக்க வேண்டும்?",
    "kn-IN": "ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಆರ್ಡರ್ ತೆಗೆದುಕೊಂಡು ಮೇನ್ ಗೇಟ್‌ಗೆ ಬಂದಿದ್ದೇನೆ. ಎಲ್ಲಿಗೆ ನೀಡಬೇಕು?",
    "ml-IN": "നമസ്കാരം! നിങ്ങളുടെ ഓർഡറുമായി ഞാൻ മെയിൻ ഗേറ്റിൽ എത്തിയിട്ടുണ്ട്. എവിടെയാണ് നൽകേണ്ടത്?",
    "mr-IN": "नमस्कार! मी तुमची ऑर्डर घेऊन मेन गेटवर पोहोचलो आहे. कुठे डिलिव्हर करू?",
    "bn-IN": "নমস্কার! আপনার অর্ডার নিয়ে আমি মেইন গেটে পৌঁছেছি। কোথায় ডেলিভারি দেব?"
  },
  customerAtCollegeAfter7: {
    "en-IN": "I am not at home right now. Please deliver the order after 7:00 PM.",
    "hi-IN": "मैं अभी घर पर नहीं हूँ। कृपया शाम 7 बजे के बाद ऑर्डर डिलीवर करें।",
    "te-IN": "నేను ఇప్పుడు ఇంట్లో లేను. దయచేసి రాత్రి 7 గంటల తర్వాత ఆర్డర్ డెలివరీ చేయండి.",
    "ta-IN": "நான் இப்போது வீட்டில் இல்லை. இரவு 7 மணிக்கு மேல் ஆர்டரைக் கொடுங்கள்.",
    "kn-IN": "ನಾನು ಈಗ ಮನೆಯಲ್ಲಿ ಇಲ್ಲ. ದಯವಿಟ್ಟು ರಾತ್ರಿ 7 ಗಂಟೆಯ ನಂತರ ಆರ್ಡರ್ ನೀಡಿ.",
    "ml-IN": "ഞാൻ ഇപ്പോൾ വീട്ടിലില്ല. ദയവായി രാത്രി 7 മണിക്ക് ശേഷം ഓർഡർ തരൂ.",
    "mr-IN": "मी सध्या घरी नाही. कृपया संध्याकाळी ७ नंतर ऑर्डर डिलिव्हर करा.",
    "bn-IN": "আমি এখন বাড়িতে নেই। দয়া করে সন্ধ্যা ৭টার পরে অর্ডারটি দিন।"
  },
  customerComingDown: {
    "en-IN": "Coming down in 2 minutes! Please wait near the gate.",
    "hi-IN": "मैं 2 मिनट में नीचे आ रहा हूँ! कृपया गेट के पास रुकें।",
    "te-IN": "2 నిమిషాల్లో కిందకు వస్తున్నాను! దయచేసి గేట్ దగ్గర ఉండండి.",
    "ta-IN": "2 நிமிடத்தில் கீழே வருகிறேன்! கேட் அருகே காத்திருங்கள்.",
    "kn-IN": "2 ನಿಮಿಷದಲ್ಲಿ ಕೆಳಗೆ ಬರುತ್ತಿದ್ದೇನೆ! ದಯವಿಟ್ಟು ಗೇಟ್ ಬಳಿ ಕಾಯಿರಿ.",
    "ml-IN": "2 മിനിറ്റിൽ താഴെ വരാം! ദയവായി ഗേറ്റിന് അടുത്ത് കാത്തുനിൽക്കൂ.",
    "mr-IN": "मी २ मिनिटांत खाली येत आहे! कृपया गेटजवळ थांबा.",
    "bn-IN": "২ মিনিটের মধ্যে নিচে আসছি! দয়া করে গেটের কাছে অপেক্ষা করুন।"
  },
  customerLeaveGuard: {
    "en-IN": "Please leave the order with the security guard at the main gate. Ask me for the handoff PIN if needed.",
    "hi-IN": "कृपया ऑर्डर मेन गेट पर सिक्योरिटी गार्ड के पास रख दें। ज़रूरत हो तो हैंडऑफ़ पिन पूछ लें।",
    "te-IN": "దయచేసి ఆర్డర్‌ను మెయిన్ గేట్ సెక్యూరిటీ గార్డ్ వద్ద ఉంచండి. అవసరమైతే హ్యాండ్‌ఆఫ్ పిన్ అడగండి.",
    "ta-IN": "ஆர்டரை பிரதான கேட் காவலாளியிடம் கொடுத்துவிடுங்கள்.",
    "kn-IN": "ದಯವಿಟ್ಟು ಆರ್ಡರ್ ಅನ್ನು ಮೇನ್ ಗೇಟ್ ಸೆಕ್ಯುರಿಟಿ ಗಾರ್ಡ್ ಬಳಿ ನೀಡಿ.",
    "ml-IN": "ഓർഡർ മെയിൻ ഗേറ്റിലെ സെക്യൂരിറ്റി ഗാർഡിനെ ഏൽപ്പിക്കൂ.",
    "mr-IN": "कृपया ऑर्डर मेन गेटवर सिक्युरिटी गार्डकडे द्या.",
    "bn-IN": "দয়া করে অর্ডারটি মেইন গেটের সিকিউরিটি গার্ডের কাছে রেখে দিন।"
  },
  customerCallGate: {
    "en-IN": "Please ring me at the main gate so I can approve gate entry.",
    "hi-IN": "मेन गेट पर पहुँचकर मुझे कॉल करें ताकि मैं गेट एंट्री अप्रूव कर दूँ।",
    "te-IN": "మెయిన్ గేట్‌కు వచ్చాక నాకు కాల్ చేయండి, నేను గేట్ ఎంట్రీ అనుమతి ఇస్తాను.",
    "ta-IN": "பிரதான கேட்டுக்கு வந்ததும் எனக்கு அழைக்கவும், நான் நுழைவு அனுமதி தருகிறேன்.",
    "kn-IN": "ಮೇನ್ ಗೇಟ್‌ಗೆ ಬಂದಾಗ ನನಗೆ ಕರೆ ಮಾಡಿ, ನಾನು ಗೇಟ್ ಎಂಟ್ರಿ ಅನುಮತಿ ನೀಡುತ್ತೇನೆ.",
    "ml-IN": "മെയിൻ ഗേറ്റിൽ എത്തുമ്പോൾ എന്നെ വിളിക്കൂ, ഞാൻ ഗേറ്റ് പ്രവേശനം അനുവദിക്കാം.",
    "mr-IN": "मेन गेटवर पोहोचल्यावर मला कॉल करा, म्हणजे मी गेट प्रवेशाची परवानगी देईन.",
    "bn-IN": "মেইন গেটে পৌঁছে আমাকে কল করবেন, আমি গেটের অনুমতি দিয়ে দেব।"
  },
  customerLeaveAtDoor: {
    "en-IN": "Please leave the package right outside the apartment door and ring the bell.",
    "hi-IN": "कृपया पैकेज फ़्लैट के दरवाज़े के बाहर रख दें और घंटी बजा दें।",
    "te-IN": "దయచేసి ప్యాకేజీని ఫ్లాట్ తలుపు బయట ఉంచి బెల్ కొట్టండి.",
    "ta-IN": "பார்சலை வீட்டுக் கதவுக்கு வெளியே வைத்துவிட்டு பெல் அடியுங்கள்.",
    "kn-IN": "ದಯವಿಟ್ಟು ಪಾರ್ಸೆಲ್ ಅನ್ನು ಫ್ಲಾಟ್ ಬಾಗಿಲ ಹೊರಗೆ ಇಟ್ಟು ಬೆಲ್ ಮಾಡಿ.",
    "ml-IN": "ദയവായി പാക്കേജ് ഫ്ലാറ്റിന്റെ വാതിലിന് പുറത്ത് വച്ച് ബെൽ അടിക്കൂ.",
    "mr-IN": "कृपया पार्सल फ्लॅटच्या दाराबाहेर ठेवा आणि बेल वाजवा.",
    "bn-IN": "দয়া করে প্যাকেজটি ফ্ল্যাটের দরজার বাইরে রেখে বেল বাজান।"
  },
  partnerTwoMins: {
    "en-IN": "I am about 2 minutes away. Reaching your drop-off spot shortly!",
    "hi-IN": "मैं बस 2 मिनट दूर हूँ। जल्द ही आपके ड्रॉप-ऑफ़ स्थान पर पहुँच रहा हूँ!",
    "te-IN": "నేను కేవలం 2 నిమిషాల దూరంలో ఉన్నాను. త్వరలోనే మీ డ్రాప్-ఆఫ్ వద్దకు వస్తున్నాను!",
    "ta-IN": "நான் இன்னும் 2 நிமிடத்தில் உங்கள் இடத்தை அடைவேன்!",
    "kn-IN": "ನಾನು ಕೇವಲ 2 ನಿಮಿಷ ದೂರದಲ್ಲಿದ್ದೇನೆ. ಶೀಘ್ರದಲ್ಲೇ ನಿಮ್ಮ ಸ್ಥಳಕ್ಕೆ ತಲುಪುತ್ತೇನೆ!",
    "ml-IN": "ഞാൻ 2 മിനിറ്റിനുള്ളിൽ നിങ്ങളുടെ ഡ്രോപ്പ്-ഓഫ് സ്ഥലത്തെത്തും!",
    "mr-IN": "मी फक्त २ मिनिटांत तुमच्या ड्रॉप-ऑफ ठिकाणी येतोय!",
    "bn-IN": "আমি আর ২ মিনিটের মধ্যেই আপনার ড্রপ-অফ লোকেশনে পৌঁছে যাচ্ছি!"
  },
  partnerAskBlock: {
    "en-IN": "Which block and flat number should I come to? I just entered the main gate.",
    "hi-IN": "मुझे किस ब्लॉक और फ़्लैट नंबर पर आना है? मैं अभी मेन गेट के अंदर आया हूँ।",
    "te-IN": "నేను ఏ బ్లాక్ మరియు ఫ్లాట్ నంబర్‌కు రావాలి? ఇప్పుడే మెయిన్ గేట్ లోపలికి వచ్చాను.",
    "ta-IN": "நான் எந்த பிளாக் மற்றும் ஃப்ளாட் எண்ணுக்கு வர வேண்டும்?",
    "kn-IN": "ನಾನು ಯಾವ ಬ్లాಕ್ ಮತ್ತು ಫ್ಲಾಟ್ ನಂಬರ್‌ಗೆ ಬರಬೇಕು?",
    "ml-IN": "ഞാൻ ഏത് ബ്ലോക്കിലും ഫ്ലാറ്റ് നമ്പറിലുമാണ് വരേണ്ടത്?",
    "mr-IN": "मला कोणत्या ब्लॉक आणि फ्लॅट क्रमांकावर यायचे आहे?",
    "bn-IN": "আমাকে কোন ব্লক ও ফ্ল্যাট নম্বরে আসতে হবে?"
  },
  partnerSuggestLater: {
    "en-IN": "I have another nearby drop first. Can I deliver at 7:30 PM instead?",
    "hi-IN": "मेरा पास में एक और ऑर्डर है। क्या मैं शाम 7:30 बजे डिलीवर कर सकता हूँ?",
    "te-IN": "దగ్గరలో మరో డెలివరీ ఉంది. నేను రాత్రి 7:30 గంటలకు తీసుకురావచ్చా?",
    "ta-IN": "அருகில் இன்னொரு டெலிவரி உள்ளது. இரவு 7:30 மணிக்கு கொண்டு வரலாமா?",
    "kn-IN": "ಹತ್ತಿರದಲ್ಲಿ ಇನ್ನೊಂದು ಡೆಲಿವರಿ ಇದೆ. ನಾನು ರಾತ್ರಿ 7:30 ಕ್ಕೆ ತರಬಹುದೇ?",
    "ml-IN": "അടുത്ത് മറ്റൊരു ഡെലിവറി ഉണ്ട്. രാത്രി 7:30-ന് എത്തിക്കാമോ?",
    "mr-IN": "जवळच दुसरी डिलिव्हरी आहे. मी संध्याकाळी ७:३० वाजता येऊ शकतो का?",
    "bn-IN": "কাছে আরেকটি ডেলিভারি আছে। আমি কি সন্ধ্যা ৭:৩০টায় দিতে পারি?"
  },
  partnerRequestPin: {
    "en-IN": "I am at the drop-off point. Please share your 4-digit handoff PIN to complete delivery.",
    "hi-IN": "मैं ड्रॉप-ऑफ़ पॉइंट पर हूँ। डिलीवरी पूरी करने के लिए कृपया 4 अंकों का हैंडऑफ़ पिन बताएं।",
    "te-IN": "నేను డ్రాప్-ఆఫ్ వద్ద ఉన్నాను. డెలివరీ పూర్తి చేయడానికి దయచేసి 4 అంకెల హ్యాండ్‌ఆఫ్ పిన్ చెప్పండి.",
    "ta-IN": "நான் டெலிவரி இடத்தில் இருக்கிறேன். டெலிவரியை முடிக்க PIN சொல்லவும்.",
    "kn-IN": "ನಾನು ಸ್ಥಳಕ್ಕೆ ಬಂದಿದ್ದೇನೆ. ದಯವಿಟ್ಟು 4 ಅಂಕಿಯ ಹ್ಯಾಂಡ್‌ಆಫ್ ಪಿನ್ ತಿಳಿಸಿ.",
    "ml-IN": "ഞാൻ ഡെലിവറി സ്ഥലത്ത് എത്തി. പൂർത്തിയാക്കാൻ 4 അക്ക PIN നൽകൂ.",
    "mr-IN": "मी ड्रॉप-ऑफ ठिकाणी आलो आहे. डिलिव्हरी पूर्ण करण्यासाठी ४-अंकी पिन सांगा.",
    "bn-IN": "আমি ডেলিভারি পয়েন্টে আছি। ডেলিভারি সম্পূর্ণ করতে অনুগ্রহ করে ৪-সংখ্যার পিন বলুন।"
  }
};

export const CUSTOMER_QUICK_REPLIES = [
  { key: "customerComingDown", stage: "near_gate" },
  { key: "customerLeaveGuard", stage: "near_gate", pref: "guard" },
  { key: "customerAtCollegeAfter7", stage: "on_way", time: "after-7" },
  { key: "customerCallGate", stage: "near_gate", pref: "call" },
  { key: "customerLeaveAtDoor", stage: "near_gate", pref: "door" }
];

export const PARTNER_QUICK_REPLIES = [
  { key: "partnerAtGate", stage: "near_gate", reply: "accepted-gate" },
  { key: "partnerTwoMins", stage: "on_way", reply: "accepted-now" },
  { key: "partnerAskBlock", stage: "near_gate" },
  { key: "partnerSuggestLater", stage: "on_way", reply: "suggest", suggestedTime: "after-730" },
  { key: "partnerRequestPin", stage: "near_gate" }
];

export function getLangInfo(code) {
  return SPOKEN_LANGUAGES.find((item) => item.code === code) || SPOKEN_LANGUAGES[0];
}

export function isSupportedSpokenLanguage(code) {
  return SPOKEN_LANGUAGES.some((item) => item.code === code);
}

export function getPhrase(phraseKey, langCode) {
  const entry = QUICK_REPLY_TEXTS[phraseKey];
  if (!entry) return "";
  return entry[langCode] || entry["en-IN"];
}

export function formatLocationShareMessage(summaryText) {
  return `Shared drop-off details: ${summaryText}`;
}

export function formatTimeMessage(roleLabel, timeLabel) {
  return `Time update (${roleLabel}): ${timeLabel}`;
}
