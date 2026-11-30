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

// Universal delivery phrases (parcels, orders, groceries, meals) across all 8 languages
export const PHRASE_BOOK = {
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
    "en-IN": "I am not at home right now. Please deliver the order after 7:00 PM at Block B.",
    "hi-IN": "मैं अभी घर पर नहीं हूँ। कृपया शाम 7 बजे के बाद ब्लॉक B पर ऑर्डर डिलीवर करें।",
    "te-IN": "నేను ఇప్పుడు ఇంట్లో లేను. దయచేసి రాత్రి 7 గంటల తర్వాత బ్లాక్ B వద్ద ఆర్డర్ ఇవ్వండి.",
    "ta-IN": "நான் இப்போது வீட்டில் இல்லை. இரவு 7 மணிக்கு மேல் பிளாக் B-க்கு ஆர்டரைக் கொடுங்கள்.",
    "kn-IN": "ನಾನು ಈಗ ಮನೆಯಲ್ಲಿ ಇಲ್ಲ. ದಯವಿಟ್ಟು ರಾತ್ರಿ 7 ಗಂಟೆಯ ನಂತರ ಬ್ಲಾಕ್ B ಗೆ ಆರ್ಡರ್ ನೀಡಿ.",
    "ml-IN": "ഞാൻ ഇപ്പോൾ വീട്ടിലില്ല. ദയവായി രാത്രി 7 മണിക്ക് ശേഷം ബ്ലോക്ക് B-യിൽ ഓർഡർ തരൂ.",
    "mr-IN": "मी सध्या घरी नाही. कृपया संध्याकाळी ७ नंतर ब्लॉक B वर ऑर्डर डिलिव्हर करा.",
    "bn-IN": "আমি এখন বাড়িতে নেই। দয়া করে সন্ধ্যা ৭টার পরে ব্লক B-তে অর্ডারটি দিন।"
  },
  partnerAccepted7: {
    "en-IN": "Sure, no problem! I will bring your order to Block B right after 7:00 PM.",
    "hi-IN": "जी बिल्कुल, कोई बात नहीं! मैं शाम 7 बजे के बाद ब्लॉक B पर आपका ऑर्डर ले आऊँगा।",
    "te-IN": "సరే, పర్వాలేదు! నేను రాత్రి 7 గంటల తర్వాత బ్లాక్ B వద్దకు మీ ఆర్డర్ తెస్తాను.",
    "ta-IN": "சரி, பிரச்சனை இல்லை! இரவு 7 மணிக்குப் பிறகு பிளாக் B-க்கு உங்கள் ஆர்டரைக் கொண்டு வருகிறேன்.",
    "kn-IN": "ಸರಿ, ತೊಂದರೆ ಇಲ್ಲ! ರಾತ್ರಿ 7 ಗಂಟೆಯ ನಂತರ ಬ್ಲಾಕ್ B ಗೆ ನಿಮ್ಮ ಆರ್ಡರ್ ತರುತ್ತೇನೆ.",
    "ml-IN": "ശരി, കുഴപ്പമില്ല! രാത്രി 7 മണിക്ക് ശേഷം ഞാൻ ബ്ലോക്ക് B-യിൽ ഓർഡർ എത്തിക്കാം.",
    "mr-IN": "हो, काही हरकत नाही! मी संध्याकाळी ७ नंतर ब्लॉक B वर ऑर्डर घेऊन येतो.",
    "bn-IN": "ঠিক আছে, কোনো সমস্যা নেই! আমি সন্ধ্যা ৭টার পরে ব্লক B-তে আপনার অর্ডার নিয়ে আসব।"
  },
  customerComingDown: {
    "en-IN": "Coming down in 2 minutes! Please wait near Block B lobby.",
    "hi-IN": "मैं 2 मिनट में नीचे आ रहा हूँ! कृपया ब्लॉक B लॉबी के पास रुकें।",
    "te-IN": "2 నిమిషాల్లో కిందకు వస్తున్నాను! దయచేసి బ్లాక్ B లాబీ దగ్గర ఉండండి.",
    "ta-IN": "2 நிமிடத்தில் கீழே வருகிறேன்! பிளாக் B லாபி அருகே காத்திருங்கள்.",
    "kn-IN": "2 ನಿಮಿಷದಲ್ಲಿ ಕೆಳಗೆ ಬರುತ್ತಿದ್ದೇನೆ! ದಯವಿಟ್ಟು ಬ್ಲಾಕ್ B ಲಾಬಿ ಬಳಿ ಕಾಯಿರಿ.",
    "ml-IN": "2 മിനിറ്റിൽ താഴെ വരാം! ദയവായി ബ്ലോക്ക് B ലോബിയിൽ കാത്തുനിൽക്കൂ.",
    "mr-IN": "मी २ मिनिटांत खाली येत आहे! कृपया ब्लॉक B लॉबीजवळ थांबा.",
    "bn-IN": "২ মিনিটের মধ্যে নিচে আসছি! দয়া করে ব্লক B লবির কাছে অপেক্ষা করুন।"
  },
  customerLeaveGuard: {
    "en-IN": "Please leave the order with the security guard at the main gate. Handoff PIN is 4821.",
    "hi-IN": "कृपया ऑर्डर मेन गेट पर सिक्योरिटी गार्ड के पास रख दें। हैंडऑफ़ पिन 4821 है।",
    "te-IN": "దయచేసి ఆర్డర్‌ను మెయిన్ గేట్ సెక్యూరిటీ గార్డ్ వద్ద ఉంచండి. హ్యాండ్‌ఆఫ్ పిన్ 4821.",
    "ta-IN": "ஆர்டரை பிரதான கேட் காவலாளியிடம் கொடுத்துவிடுங்கள். PIN 4821.",
    "kn-IN": "ದಯವಿಟ್ಟು ಆರ್ಡರ್ ಅನ್ನು ಮೇನ್ ಗೇಟ್ ಸೆಕ್ಯುರಿಟಿ ಗಾರ್ಡ್ ಬಳಿ ನೀಡಿ. ಪಿನ್ 4821.",
    "ml-IN": "ഓർഡർ മെയിൻ ഗേറ്റിലെ സെക്യൂരിറ്റി ഗാർഡിനെ ഏൽപ്പിക്കൂ. ഹാൻഡ്ഓഫ് പിൻ 4821.",
    "mr-IN": "कृपया ऑर्डर मेन गेटवर सिक्युरिटी गार्डकडे द्या. हँडऑफ पिन ४८२१ आहे.",
    "bn-IN": "দয়া করে অর্ডারটি মেইন গেটের সিকিউরিটি গার্ডের কাছে রেখে দিন। পিন ৪৮২১।"
  },
  customerCallGate: {
    "en-IN": "Please connect or ring me at the main gate so I can approve gate entry.",
    "hi-IN": "मेन गेट पर पहुँचकर मुझे कॉल करें ताकि मैं गेट एंट्री अप्रूव कर दूँ।",
    "te-IN": "మెయిన్ గేట్‌కు వచ్చాక నాకు కాల్ చేయండి, నేను గేట్ ఎంట్రీ అనుమతి ఇస్తాను.",
    "ta-IN": "பிரதான கேட்டுக்கு வந்ததும் எனக்கு அழைக்கவும், நான் நுழைவு அனுமதி தருகிறேன்.",
    "kn-IN": "ಮೇನ್ ಗೇಟ್‌ಗೆ ಬಂದಾಗ ನನಗೆ ಕರೆ ಮಾಡಿ, ನಾನು ಗೇಟ್ ಎಂಟ್ರಿ ಅನುಮತಿ ನೀಡುತ್ತೇನೆ.",
    "ml-IN": "മെയിൻ ഗേറ്റിൽ എത്തുമ്പോൾ എന്നെ വിളിക്കൂ, ഞാൻ ഗേറ്റ് പ്രവേശനം അനുവദിക്കാം.",
    "mr-IN": "मेन गेटवर पोहोचल्यावर मला कॉल करा, म्हणजे मी गेट प्रवेशाची परवानगी देईन.",
    "bn-IN": "মেইন গেটে পৌঁছে আমাকে কল করবেন, আমি গেটের অনুমতি দিয়ে দেব।"
  },
  partnerAskBlock: {
    "en-IN": "Which block and flat number should I come to? I just entered the main gate.",
    "hi-IN": "मुझे किस ब्लॉक और फ़्लैट नंबर पर आना है? मैं अभी मेन गेट के अंदर आया हूँ।",
    "te-IN": "నేను ఏ బ్లాక్ మరియు ఫ్లాట్ నంబర్‌కు రావాలి? ఇప్పుడే మెయిన్ గేట్ లోపలికి వచ్చాను.",
    "ta-IN": "நான் எந்த பிளாக் மற்றும் ஃப்ளாட் எண்ணுக்கு வர வேண்டும்? இப்போதுதான் கேட் உள்ளே வந்தேன்.",
    "kn-IN": "ನಾನು ಯಾವ ಬ్లాಕ್ ಮತ್ತು ಫ್ಲಾಟ್ ನಂಬರ್‌ಗೆ ಬರಬೇಕು? ಈಗಷ್ಟೇ ಗೇಟ್ ಒಳಗೆ ಬಂದಿದ್ದೇನೆ.",
    "ml-IN": "ഞാൻ ഏത് ബ്ലോക്കിലും ഫ്ലാറ്റ് നമ്പറിലുമാണ് വരേണ്ടത്? ഇപ്പോൾ ഗേറ്റിനകത്ത് കടന്നു.",
    "mr-IN": "मला कोणत्या ब्लॉक आणि फ्लॅट क्रमांकावर यायचे आहे? मी आत्ताच गेटमधून आत आलो आहे.",
    "bn-IN": "আমাকে কোন ব্লক ও ফ্ল্যাট নম্বরে আসতে হবে? আমি এইমাত্র গেটের ভেতরে ঢুকলাম।"
  },
  partnerLeftWithGuard: {
    "en-IN": "I have handed your order to the security guard and verified PIN 4821. Thank you!",
    "hi-IN": "मैंने आपका ऑर्डर सिक्योरिटी गार्ड को दे दिया है और पिन 4821 सत्यापित किया। धन्यवाद!",
    "te-IN": "మీ ఆర్డర్‌ను సెక్యూరిటీ గార్డ్‌కు ఇచ్చి పిన్ 4821 నిర్ధారించాను. ధన్యవాదాలు!",
    "ta-IN": "உங்கள் ஆர்டரை காவலாளியிடம் கொடுத்து PIN 4821 உறுதிப்படுத்தினேன். நன்றி!",
    "kn-IN": "ನಿಮ್ಮ ಆರ್ಡರ್ ಅನ್ನು ಸೆಕ್ಯುರಿಟಿ ಗಾರ್ಡ್‌ಗೆ ನೀಡಿ ಪಿನ್ 4821 ದೃಢೀಕರಿಸಿದ್ದೇನೆ. ಧನ್ಯವಾದ!",
    "ml-IN": "നിങ്ങളുടെ ഓർഡർ സെക്യൂരിറ്റി ഗാർഡിന് കൈമാറി പിൻ 4821 ഉറപ്പാക്കിയിട്ടുണ്ട്. നന്ദി!",
    "mr-IN": "मी तुमची ऑर्डर सिक्युरिटी गार्डकडे दिली आहे आणि पिन ४८२१ तपासला आहे. धन्यवाद!",
    "bn-IN": "আমি আপনার অর্ডার সিকিউরিটি গার্ডের কাছে দিয়ে পিন ৪৮২১ যাচাই করেছি। ধন্যবাদ!"
  },
  partnerTwoMins: {
    "en-IN": "I am just 2 minutes away on my scooter. Reaching your drop-off spot shortly!",
    "hi-IN": "मैं बस 2 मिनट दूर हूँ। जल्द ही आपके ड्रॉप-ऑफ़ स्थान पर पहुँच रहा हूँ!",
    "te-IN": "నేను కేవలం 2 నిమిషాల దూరంలో ఉన్నాను. త్వరలోనే మీ డ్రాప్-ఆఫ్ వద్దకు వస్తున్నాను!",
    "ta-IN": "நான் இன்னும் 2 நிமிடத்தில் வருகிறேன். உங்கள் இடத்தை விரைவில் அடைவேன்!",
    "kn-IN": "ನಾನು ಕೇವಲ 2 ನಿಮಿಷ ದೂರದಲ್ಲಿದ್ದೇನೆ. ಶೀಘ್ರದಲ್ಲೇ ನಿಮ್ಮ ಸ್ಥಳಕ್ಕೆ ತಲುಪುತ್ತೇನೆ!",
    "ml-IN": "ഞാൻ 2 മിനിറ്റിനുള്ളിൽ എത്തും. ഉടൻ നിങ്ങളുടെ ഡ്രോപ്പ്-ഓഫ് സ്ഥലത്തെത്തും!",
    "mr-IN": "मी फक्त २ मिनिटांत पोहोचत आहे. लवकरच तुमच्या ड्रॉप-ऑफ ठिकाणी येतोय!",
    "bn-IN": "আমি আর ২ মিনিটের মধ্যেই আপনার ড্রপ-অফ লোকেশনে পৌঁছে যাচ্ছি!"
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
  customerThanksConfirm: {
    "en-IN": "Thank you! The drop-off details and time look good to me.",
    "hi-IN": "धन्यवाद! पता और डिलीवरी का समय मुझे सही लग रहा है।",
    "te-IN": "ధన్యవాదాలు! చిరునామా మరియు సమయం నాకు సరిపోతాయి.",
    "ta-IN": "நன்றி! இடமும் நேரமும் எனக்கு சரியாக உள்ளது.",
    "kn-IN": "ಧನ್ಯವಾದಗಳು! ವಿಳಾಸ ಮತ್ತು ಸಮಯ ನನಗೆ ಸರಿ ಇದೆ.",
    "ml-IN": "നന്ദി! സ്ഥലവും സമയവും എനിക്ക് ശരിയാണ്.",
    "mr-IN": "धन्यवाद! पत्ता आणि डिलिव्हरीची वेळ मला योग्य वाटत आहे.",
    "bn-IN": "ধন্যবাদ! ঠিকানা ও ডেলিভারির সময় আমার ঠিক আছে।"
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
  }
};

export const CUSTOMER_QUICK_REPLIES = [
  { key: "customerComingDown", replyKey: "partnerTwoMins", stage: "near_gate" },
  { key: "customerLeaveGuard", replyKey: "partnerLeftWithGuard", stage: "near_gate", pref: "guard" },
  { key: "customerAtCollegeAfter7", replyKey: "partnerAccepted7", stage: "on_way", time: "after-7", reply: "accepted-7" },
  { key: "customerCallGate", replyKey: "partnerAtGate", stage: "near_gate", pref: "call" },
  { key: "customerLeaveAtDoor", replyKey: "partnerAskBlock", stage: "near_gate", pref: "door" }
];

export const PARTNER_QUICK_REPLIES = [
  { key: "partnerAtGate", stage: "near_gate", reply: "accepted-gate" },
  { key: "partnerTwoMins", stage: "on_way", reply: "accepted-now" },
  { key: "partnerAskBlock", stage: "near_gate" },
  { key: "partnerSuggestLater", stage: "on_way", reply: "suggest", suggestedTime: "after-730" },
  { key: "partnerLeftWithGuard", stage: "near_gate", pref: "guard" }
];

export const SCENARIOS = [
  {
    id: "gate",
    titleKey: "scenarioGate",
    stage: "near_gate",
    pref: "hand",
    time: "now",
    reply: "accepted-gate",
    building: "Sri Sai Apartments",
    apartment: "Flat 302",
    floor: "3rd Floor",
    landmarkKey: "landmarkLobby",
    turns: [
      { speaker: "partner", phraseKey: "partnerAtGate" },
      { speaker: "customer", phraseKey: "customerComingDown" }
    ]
  },
  {
    id: "evening",
    titleKey: "scenarioEvening",
    stage: "on_way",
    pref: "hand",
    time: "after-7",
    reply: "accepted-7",
    building: "Sri Sai Apartments",
    apartment: "Flat 302",
    floor: "3rd Floor",
    landmarkKey: "landmarkDoor",
    turns: [
      { speaker: "partner", phraseKey: "partnerAtGate" },
      { speaker: "customer", phraseKey: "customerAtCollegeAfter7" },
      { speaker: "partner", phraseKey: "partnerAccepted7" }
    ]
  },
  {
    id: "guard",
    titleKey: "scenarioGuard",
    stage: "near_gate",
    pref: "guard",
    time: "now",
    reply: "accepted-gate",
    building: "Sri Sai Apartments",
    apartment: "Flat 302",
    floor: "Ground Gate",
    landmarkKey: "landmarkGuard",
    turns: [
      { speaker: "customer", phraseKey: "customerLeaveGuard" },
      { speaker: "partner", phraseKey: "partnerLeftWithGuard" }
    ]
  }
];

export function getLangInfo(code) {
  return SPOKEN_LANGUAGES.find((item) => item.code === code) || SPOKEN_LANGUAGES[0];
}

export function isSupportedSpokenLanguage(code) {
  return SPOKEN_LANGUAGES.some((item) => item.code === code);
}

export function getPhrase(phraseKey, langCode) {
  const entry = PHRASE_BOOK[phraseKey];
  if (!entry) return "";
  return entry[langCode] || entry["en-IN"];
}

// Multilingual intent matcher covering English, Romanized Hindi/Telugu, and native scripts
const PHRASE_RULES = [
  {
    key: "customerLeaveGuard",
    terms: [
      "guard", "security", "watchman",
      "గార్డ్", "సెక్యూరిటీ", "watchman", "guard daggara",
      "गार्ड", "सिक्योरिटी", "चौकीदार", "guard ke paas", "security ke paas"
    ]
  },
  {
    key: "customerLeaveAtDoor",
    terms: [
      "door", "outside", "bell",
      "తలుపు", "బయట", "bayata", "door bayata",
      "दरवाज़े", "बाहर", "घंटी", "darwaze", "bahar"
    ]
  },
  {
    key: "partnerSuggestLater",
    terms: [
      "7:30", "730", "another time", "reschedule",
      "సమయం", "7:30 ki", "730 ki",
      "दूसरा समय", "7:30 baje"
    ]
  },
  {
    key: "partnerAccepted7",
    terms: [
      "sure", "okay i will", "accepted", "no problem",
      "పర్వాలేదు", "సరే", "parvaledu", "sare",
      "बिल्कुल", "आ जाऊँगा", "koi baat nahi", "theek hai", "aa jaunga"
    ]
  },
  {
    key: "customerAtCollegeAfter7",
    terms: [
      "7", "evening", "college", "not at home", "7:00",
      "రాత్రి", "సాయంత్రం", "కాలేజీ", "ఇంట్లో", "nenu college", "tarvata randi", "sayantram",
      "शाम", "कॉलेज", "घर", "7 baje ke baad", "college mein", "ghar par nahi"
    ]
  },
  {
    key: "partnerAskBlock",
    terms: [
      "which block", "which floor", "flat number", "where are you",
      "ఎక్కడ", "ఏ బ్లాక్", "ekkada", "block enti", "flat number",
      "कहाँ", "किस ब्लॉक", "फ़्लैट", "kahan", "kaun sa block", "flat kya"
    ]
  },
  {
    key: "partnerAtGate",
    terms: [
      "gate", "arrived", "reached",
      "మెయిన్ గేట్", "వచ్చాను", "గేట్", "gate daggara", "vachanu",
      "मेन गेट", "पहुँच", "गेट", "aa gaye", "aa gaya", "main gate pe", "pahunch gaya"
    ]
  },
  {
    key: "customerComingDown",
    terms: [
      "coming", "wait", "2 min", "down",
      "కిందకు", "వస్తున్నాను", "kinda", "vastunna", "2 mins", "agandi",
      "नीचे", "मिनट", "रुकें", "niche aa raha", "ruko", "aa rahi"
    ]
  },
  {
    key: "customerCallGate",
    terms: ["call", "ring", "phone", "కాల్", "ఫోన్", "call cheyandi", "कॉल", "फ़ोन", "call karo"]
  },
  {
    key: "customerThanksConfirm",
    terms: ["thank", "confirm", "looks good", "ధన్యవాదాలు", "धन्यवाद", "शुक्रिया", "dhanyavad"]
  }
];

export function matchPhraseKey(text) {
  if (!text || typeof text !== "string") return null;
  const lower = text.trim().toLowerCase();
  for (const rule of PHRASE_RULES) {
    if (rule.terms.some((term) => lower.includes(term.toLowerCase()))) {
      return rule.key;
    }
  }
  return null;
}

// Structured location-sharing message across all supported languages
const LOCATION_SHARE_TEMPLATES = {
  "en-IN": "Shared drop-off details: {summary}",
  "hi-IN": "साझा किया गया ड्रॉप-ऑफ़ पता: {summary}",
  "te-IN": "పంచుకున్న డ్రాప్-ఆఫ్ వివరాలు: {summary}",
  "ta-IN": "பகிரப்பட்ட இறக்கும் விவரம்: {summary}",
  "kn-IN": "ಹಂಚಿಕೊಂಡ ಡ್ರಾಪ್-ಆಫ್ ವಿವರಗಳು: {summary}",
  "ml-IN": "പങ്കിട്ട ഡ്രോപ്പ്-ഓഫ് വിവരങ്ങൾ: {summary}",
  "mr-IN": "शेअर केलेला ड्रॉप-ऑफ पत्ता: {summary}",
  "bn-IN": "শেয়ার করা ড্রপ-অফ ঠিকানা: {summary}"
};

export function formatLocationShareMessage(langCode, summaryText) {
  const tpl = LOCATION_SHARE_TEMPLATES[langCode] || LOCATION_SHARE_TEMPLATES["en-IN"];
  return tpl.replace("{summary}", summaryText);
}

// Structured time-coordination message across all supported languages
const TIME_SHARE_TEMPLATES = {
  "en-IN": "Time update ({role}): {timeLabel}",
  "hi-IN": "समय अपडेट ({role}): {timeLabel}",
  "te-IN": "సమయం అప్‌డేట్ ({role}): {timeLabel}",
  "ta-IN": "நேர புதுப்பிப்பு ({role}): {timeLabel}",
  "kn-IN": "ಸಮಯದ ನವೀಕರಣ ({role}): {timeLabel}",
  "ml-IN": "സമയ വിവരം ({role}): {timeLabel}",
  "mr-IN": "वेळ अपडेट ({role}): {timeLabel}",
  "bn-IN": "সময় আপডেট ({role}): {timeLabel}"
};

export function formatTimeMessage(langCode, roleLabel, timeLabel) {
  const tpl = TIME_SHARE_TEMPLATES[langCode] || TIME_SHARE_TEMPLATES["en-IN"];
  return tpl.replace("{role}", roleLabel).replace("{timeLabel}", timeLabel);
}
