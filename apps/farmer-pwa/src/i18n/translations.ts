import type { Language } from '../types/domain';

export interface Translations {
  appName: string;
  tagline: string;
  simulatedBadge: string;
  demoFastMode: string;
  injectAnomaly: string;
  offlineBanner: string;
  onlineSyncedBanner: string;
  common: {
    back: string;
    listen: string;
    stopListening: string;
    justNow: string;
    lastUpdated: string;
    viewDetails: string;
    close: string;
    save: string;
    loading: string;
    confirmExpert: string;
    simulated: string;
    farmerMode: string;
    officerConsole: string;
  };
  home: {
    tapAndSpeak: string;
    tapAndSpeakSub: string;
    listeningNow: string;
    voiceNotSupported: string;
    tiles: {
      pondStatus: string;
      checkShrimp: string;
      nearbyAlerts: string;
      remedyGuide: string;
      reportIssue: string;
      farmTrends: string;
    };
    languageLabel: string;
    listenScript: string;
  };
  pondStatus: {
    title: string;
    healthyTitle: string;
    healthySub: string;
    watchTitle: string;
    watchSub: string;
    highTitle: string;
    highSub: string;
    temperature: string;
    ph: string;
    tds: string;
    salinity: string;
    listenToSummary: string;
    trend24h: string;
    trend7d: string;
    safeRangeLabel: string;
    tapCardHint: string;
  };
  checkShrimp: {
    title: string;
    instruction: string;
    takePhoto: string;
    uploadGallery: string;
    useSample: string;
    retake: string;
    analyzeNow: string;
    voiceGuide: string;
    cameraError: string;
    voiceGuideScript: string;
    compressing: string;
  };
  healthResult: {
    title: string;
    bannerHigh: string;
    bannerWatch: string;
    bannerHealthy: string;
    possiblePrefix: string;
    riskLevelLabel: string;
    riskHigh: string;
    riskWatch: string;
    riskHealthy: string;
    whyTitle: string;
    listenToDetails: string;
    openRemedies: string;
    reportToOfficer: string;
  };
  nearbyAlerts: {
    title: string;
    inYourArea: string;
    highRiskFarms: string;
    underWatch: string;
    noRisk: string;
    yourPond: string;
    clusterDetailsTitle: string;
    farmsAffected: string;
    signalsLabel: string;
    listenScriptPrefix: string;
  };
  remedyGuide: {
    title: string;
    recommendedTitle: string;
    basedOnRisk: string;
    listenToSteps: string;
    completedCount: string;
  };
  report: {
    title: string;
    voiceFillBtn: string;
    voiceFillListening: string;
    voiceFillHint: string;
    mortalityLabel: string;
    mortalityNone: string;
    mortalityFew: string;
    mortalityMany: string;
    mortalityCountLabel: string;
    feedingLabel: string;
    feedingNormal: string;
    feedingSlightlyLess: string;
    feedingMuchLess: string;
    signsLabel: string;
    signs: {
      white_spots: string;
      red_body: string;
      loose_shell: string;
      surface_swimming: string;
      empty_gut: string;
      black_gills: string;
    };
    attachPhoto: string;
    recordVoice: string;
    stopRecording: string;
    playVoice: string;
    gpsAttached: string;
    submitBtn: string;
    savedOfflineMsg: string;
    submittedMsg: string;
    listenScript: string;
  };
  farmView: {
    title: string;
    sensorTrends: string;
    recentReports: string;
    noReports: string;
    queuedChip: string;
    syncedChip: string;
    listenScript: string;
  };
  officer: {
    title: string;
    subtitle: string;
    tabs: {
      map: string;
      alerts: string;
      eval: string;
      gap: string;
    };
    daySliderLabel: string;
    playTimeline: string;
    pauseTimeline: string;
    flaggedClusters: string;
    clusterId: string;
    windowLabel: string;
    contributingFarms: string;
    contributingSignals: string;
    recommendedOfficerAction: string;
    runEvaluation: string;
    runningEvaluation: string;
    detectionRate: string;
    falseAlarmRate: string;
    medianDelay: string;
    targetPass: string;
    targetFail: string;
    chartTitle: string;
    gapToggleLabel: string;
    gapStatusNormal: string;
    gapStatusActive: string;
    gapExplanation: string;
    falseAlertsInGap: string;
    listenScript: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appName: 'AquaSentry',
    tagline: 'AI-Powered Shrimp Health Assistant',
    simulatedBadge: 'Simulated',
    demoFastMode: 'Demo 2s',
    injectAnomaly: 'Inject Anomaly',
    offlineBanner: 'Offline mode — reports saved locally & sync automatically',
    onlineSyncedBanner: 'Online — all queued reports synced',
    common: {
      back: 'Back',
      listen: 'Listen',
      stopListening: 'Stop',
      justNow: 'Just now',
      lastUpdated: 'Last updated',
      viewDetails: 'View Details',
      close: 'Close',
      save: 'Save',
      loading: 'Loading...',
      confirmExpert: 'Please confirm with an expert or lab test.',
      simulated: 'Simulated',
      farmerMode: 'Farmer App',
      officerConsole: 'Officer Console',
    },
    home: {
      tapAndSpeak: 'Tap & Speak',
      tapAndSpeakSub: 'I will help you with your pond',
      listeningNow: 'Listening… say "Pond status", "Check shrimp", or "Report"',
      voiceNotSupported: 'Voice recognition unavailable here — tap any tile below.',
      tiles: {
        pondStatus: 'Pond Status',
        checkShrimp: 'Check Shrimp',
        nearbyAlerts: 'Nearby Alerts',
        remedyGuide: 'Remedy Guide',
        reportIssue: 'Report Issue',
        farmTrends: 'Farm View',
      },
      languageLabel: 'English',
      listenScript:
        'Welcome to AquaSentry. Tap the microphone to speak, or select Pond Status, Check Shrimp, Nearby Alerts, or Remedy Guide.',
    },
    pondStatus: {
      title: 'Pond Status',
      healthyTitle: 'Pond is Healthy',
      healthySub: 'All values are in safe range',
      watchTitle: 'Pond Under Watch',
      watchSub: 'One or more values drifting near limit',
      highTitle: 'High Risk Pond Alert',
      highSub: 'Water parameters outside safe range',
      temperature: 'Temperature',
      ph: 'pH',
      tds: 'TDS',
      salinity: 'Salinity',
      listenToSummary: 'Listen to Summary',
      trend24h: '24 h',
      trend7d: '7 d',
      safeRangeLabel: 'Safe range',
      tapCardHint: 'Tap any parameter card for 24h / 7d trend',
    },
    checkShrimp: {
      title: 'Check Shrimp Health',
      instruction: 'Take a clear photo of a shrimp (from pond)',
      takePhoto: 'Capture Photo',
      uploadGallery: 'Gallery',
      useSample: 'Demo Sample',
      retake: 'Retake',
      analyzeNow: 'Analyze Risk',
      voiceGuide: 'Voice Guide',
      cameraError: 'Camera permission unavailable. Use Gallery or Demo Sample.',
      voiceGuideScript:
        'Hold your phone steady over a shrimp on a clean tray or palm, ensure good light, and tap the green camera button.',
      compressing: 'Compressing photo…',
    },
    healthResult: {
      title: 'Health Result',
      bannerHigh: 'Disease Risk Detected',
      bannerWatch: 'Moderate Stress Watch',
      bannerHealthy: 'Low Disease Risk',
      possiblePrefix: 'Possible:',
      riskLevelLabel: 'Risk Level:',
      riskHigh: 'High',
      riskWatch: 'Medium',
      riskHealthy: 'Low',
      whyTitle: 'Why?',
      listenToDetails: 'Listen to Details',
      openRemedies: 'See Remedy Steps',
      reportToOfficer: 'Submit Pond Report',
    },
    nearbyAlerts: {
      title: 'Nearby Farm Alerts',
      inYourArea: 'In your area (10 km)',
      highRiskFarms: 'High Risk Farms',
      underWatch: 'Under Watch',
      noRisk: 'No Risk',
      yourPond: 'Your Pond',
      clusterDetailsTitle: 'Active Risk Clusters (10 km)',
      farmsAffected: 'farms',
      signalsLabel: 'Signals',
      listenScriptPrefix: 'In your 10 kilometer area:',
    },
    remedyGuide: {
      title: 'Remedy Guide',
      recommendedTitle: 'Recommended Actions',
      basedOnRisk: '(Based on risk)',
      listenToSteps: 'Listen to Steps',
      completedCount: 'completed',
    },
    report: {
      title: 'Report Pond Issue',
      voiceFillBtn: 'Speak in Telugu / English to Fill',
      voiceFillListening: 'Listening… describe mortality, feed, or signs',
      voiceFillHint: 'Or tap icons below manually',
      mortalityLabel: 'Shrimp Mortality',
      mortalityNone: 'None',
      mortalityFew: 'Few',
      mortalityMany: 'Many',
      mortalityCountLabel: 'Approx. dead count',
      feedingLabel: 'Feeding Level',
      feedingNormal: 'Normal',
      feedingSlightlyLess: 'Slightly Less',
      feedingMuchLess: 'Much Less',
      signsLabel: 'Observed Signs',
      signs: {
        white_spots: 'White Spots',
        red_body: 'Red Body',
        loose_shell: 'Loose Shell',
        surface_swimming: 'Surface Swim',
        empty_gut: 'Empty Gut',
        black_gills: 'Black Gills',
      },
      attachPhoto: 'Attach Photo',
      recordVoice: 'Record Voice Note',
      stopRecording: 'Stop Recording',
      playVoice: 'Play Voice Note',
      gpsAttached: 'GPS & Pond ID attached',
      submitBtn: 'Submit Report',
      savedOfflineMsg: 'Saved, will send when online',
      submittedMsg: 'Report sent to fisheries network',
      listenScript:
        'Select shrimp mortality, feeding change, and visible signs. You can attach a photo or record a voice note, then tap Submit Report.',
    },
    farmView: {
      title: 'Farm View',
      sensorTrends: 'Water Quality Trends',
      recentReports: 'Recent Reports',
      noReports: 'No reports submitted yet.',
      queuedChip: 'Queued Offline',
      syncedChip: 'Synced',
      listenScript: 'Viewing your pond sensor trends and recent farmer reports.',
    },
    officer: {
      title: 'R2 Officer Console',
      subtitle: 'Regional Cluster Early Warning',
      tabs: {
        map: 'Outbreaks',
        alerts: 'Alerts',
        eval: 'Evaluation',
        gap: 'Gap Test',
      },
      daySliderLabel: 'Timeline Day',
      playTimeline: 'Play',
      pauseTimeline: 'Pause',
      flaggedClusters: 'Flagged Clusters',
      clusterId: 'Cluster ID',
      windowLabel: 'Window',
      contributingFarms: 'Contributing Farms',
      contributingSignals: 'Contributing Signals',
      recommendedOfficerAction: 'Recommended Officer Action',
      runEvaluation: 'Run Evaluation',
      runningEvaluation: 'Running ST-DBSCAN Evaluation…',
      detectionRate: 'Detection Rate',
      falseAlarmRate: 'False Alarm Rate',
      medianDelay: 'Median Detection Delay',
      targetPass: 'Target Met',
      targetFail: 'Below Target',
      chartTitle: 'Detected vs Injected Outbreaks',
      gapToggleLabel: 'Simulate missing/late reports (30% silent 48h)',
      gapStatusNormal: 'Reporting baseline nominal',
      gapStatusActive: 'Data gap, confidence reduced — 0 false alerts fired',
      gapExplanation:
        'AquaSentry never treats missing farmer reports as disease signals. Late-arrival watermarking and per-farm reporting baselines prevent false outbreak clusters during connectivity outages.',
      falseAlertsInGap: 'False outbreak alerts during gap',
      listenScript:
        'Officer console showing regional shrimp farm clusters, contributing multi-farm signals, and ST-DBSCAN evaluation metrics.',
    },
  },
  te: {
    appName: 'ఆక్వాసెంట్రీ',
    tagline: 'AI ఆధారిత రొయ్యల ఆరోగ్య సహాయకుడు',
    simulatedBadge: 'సిమ్యులేటెడ్',
    demoFastMode: 'డెమో 2సె',
    injectAnomaly: 'సమస్య చూపు',
    offlineBanner: 'ఆఫ్‌లైన్ మోడ్ — నివేదికలు సేవ్ అయ్యాయి, నెట్‌వర్క్ రాగానే పంపబడతాయి',
    onlineSyncedBanner: 'ఆన్‌లైన్ — అన్ని నివేదికలు పంపబడ్డాయి',
    common: {
      back: 'వెనుకకు',
      listen: 'వినండి',
      stopListening: 'ఆపండి',
      justNow: 'ఇప్పుడే',
      lastUpdated: 'చివరి అప్‌డేట్',
      viewDetails: 'వివరాలు చూడండి',
      close: 'మూసివేయి',
      save: 'సేవ్ చేయి',
      loading: 'లోడ్ అవుతోంది...',
      confirmExpert: 'దయచేసి నిపుణుడు లేదా ల్యాబ్ పరీక్ష ద్వారా నిర్ధారించుకోండి.',
      simulated: 'సిమ్యులేటెడ్',
      farmerMode: 'రైతు యాప్',
      officerConsole: 'అధికారి కన్సోల్',
    },
    home: {
      tapAndSpeak: 'నొక్కి మాట్లాడండి',
      tapAndSpeakSub: 'మీ చెరువు విషయంలో నేను సహాయం చేస్తాను',
      listeningNow: 'వింటున్నాను… "చెరువు స్థితి", "రొయ్య పరీక్ష", లేదా "నివేదిక" అని చెప్పండి',
      voiceNotSupported: 'వాయిస్ గుర్తింపు అందుబాటులో లేదు — క్రింది బటన్‌లను నొక్కండి.',
      tiles: {
        pondStatus: 'చెరువు స్థితి',
        checkShrimp: 'రొయ్య పరీక్ష',
        nearbyAlerts: 'సమీప హెచ్చరికలు',
        remedyGuide: 'నివారణ మార్గం',
        reportIssue: 'సమస్య నివేదించు',
        farmTrends: 'ఫామ్ వివరాలు',
      },
      languageLabel: 'తెలుగు',
      listenScript:
        'ఆక్వాసెంట్రీకి స్వాగతం. మాట్లాడటానికి మైక్ నొక్కండి లేదా చెరువు స్థితి, రొయ్య పరీక్ష, సమీప హెచ్చరికలు లేదా నివారణ మార్గం ఎంచుకోండి.',
    },
    pondStatus: {
      title: 'చెరువు స్థితి',
      healthyTitle: 'చెరువు ఆరోగ్యంగా ఉంది',
      healthySub: 'అన్ని విలువలు సురక్షిత స్థాయిలో ఉన్నాయి',
      watchTitle: 'చెరువు పరిశీలనలో ఉంది',
      watchSub: 'కొన్ని విలువలు పరిమితికి దగ్గరగా మారుతున్నాయి',
      highTitle: 'అధిక ప్రమాద హెచ్చరిక',
      highSub: 'నీటి నాణ్యత సురక్షిత పరిధి దాటింది',
      temperature: 'ఉష్ణోగ్రత',
      ph: 'pH విలువ',
      tds: 'TDS',
      salinity: 'లవణీయత',
      listenToSummary: 'సారాంశం వినండి',
      trend24h: '24 గం',
      trend7d: '7 రో',
      safeRangeLabel: 'సురక్షిత పరిధి',
      tapCardHint: 'గ్రాఫ్ చూడటానికి ఏదైనా కార్డ్ నొక్కండి',
    },
    checkShrimp: {
      title: 'రొయ్య ఆరోగ్య పరీక్ష',
      instruction: 'చెరువులోని రొయ్య యొక్క స్పష్టమైన ఫోటో తీయండి',
      takePhoto: 'ఫోటో తీయండి',
      uploadGallery: 'గ్యాలరీ',
      useSample: 'డెమో ఫోటో',
      retake: 'మళ్ళీ తీయండి',
      analyzeNow: 'ప్రమాదం అంచనా వేయి',
      voiceGuide: 'వాయిస్ గైడ్',
      cameraError: 'కెమెరా అందుబాటులో లేదు. గ్యాలరీ లేదా డెమో ఫోటో ఉపయోగించండి.',
      voiceGuideScript:
        'శుభ్రమైన ట్రే లేదా చేతిపై రొయ్యను ఉంచి మంచి వెలుతురులో ఫోన్ స్థిరంగా పట్టుకుని ఆకుపచ్చ కెమెరా బటన్ నొక్కండి.',
      compressing: 'ఫోటో సిద్ధమవుతోంది…',
    },
    healthResult: {
      title: 'ఆరోగ్య ఫలితం',
      bannerHigh: 'వ్యాధి ప్రమాదం గుర్తించబడింది',
      bannerWatch: 'మధ్యస్థ ఒత్తిడి పరిశీలన',
      bannerHealthy: 'తక్కువ వ్యాధి ప్రమాదం',
      possiblePrefix: 'సంభావ్య వ్యాధి:',
      riskLevelLabel: 'ప్రమాద స్థాయి:',
      riskHigh: 'అధికం',
      riskWatch: 'మధ్యస్థం',
      riskHealthy: 'తక్కువ',
      whyTitle: 'ఎందుకు?',
      listenToDetails: 'వివరాలు వినండి',
      openRemedies: 'నివారణ చర్యలు చూడండి',
      reportToOfficer: 'చెరువు నివేదిక పంపండి',
    },
    nearbyAlerts: {
      title: 'సమీప ఫామ్ హెచ్చరికలు',
      inYourArea: 'మీ ప్రాంతంలో (10 కి.మీ)',
      highRiskFarms: 'అధిక ప్రమాద ఫామ్‌లు',
      underWatch: 'పరిశీలనలో',
      noRisk: 'ప్రమాదం లేదు',
      yourPond: 'మీ చెరువు',
      clusterDetailsTitle: 'సమీప క్లస్టర్ వివరాలు (10 కి.మీ)',
      farmsAffected: 'ఫామ్‌లు',
      signalsLabel: 'సంకేతాలు',
      listenScriptPrefix: 'మీ 10 కిలోమీటర్ల పరిధిలో:',
    },
    remedyGuide: {
      title: 'నివారణ మార్గదర్శి',
      recommendedTitle: 'సిఫార్సు చేసిన చర్యలు',
      basedOnRisk: '(ప్రమాదం ఆధారంగా)',
      listenToSteps: 'దశలు వినండి',
      completedCount: 'పూర్తయ్యాయి',
    },
    report: {
      title: 'సమస్య నివేదిక',
      voiceFillBtn: 'తెలుగులో మాట్లాడి ఫారమ్ నింపండి',
      voiceFillListening: 'వింటున్నాను… మరణాలు, మేత లేదా లక్షణాలు చెప్పండి',
      voiceFillHint: 'లేదా క్రింది చిహ్నాలను నొక్కండి',
      mortalityLabel: 'రొయ్యల మరణాలు',
      mortalityNone: 'లేవు',
      mortalityFew: 'కొన్ని',
      mortalityMany: 'ఎక్కువ',
      mortalityCountLabel: 'సుమారు సంఖ్య',
      feedingLabel: 'మేత స్వీకరణ',
      feedingNormal: 'సాధారణం',
      feedingSlightlyLess: 'కొంచెం తక్కువ',
      feedingMuchLess: 'చాలా తక్కువ',
      signsLabel: 'కనిపించిన లక్షణాలు',
      signs: {
        white_spots: 'తెల్ల మచ్చలు',
        red_body: 'ఎర్ర శరీరం',
        loose_shell: 'వదులైన పొట్టు',
        surface_swimming: 'పైకి ఈదడం',
        empty_gut: 'ఖాళీ పేగు',
        black_gills: 'నల్ల మొప్పలు',
      },
      attachPhoto: 'రొయ్య ఫోటో జతచేయండి',
      recordVoice: 'వాయిస్ నోట్ రికార్డ్ చేయి',
      stopRecording: 'రికార్డింగ్ ఆపండి',
      playVoice: 'వాయిస్ వినండి',
      gpsAttached: 'GPS & చెరువు ID జతచేయబడింది',
      submitBtn: 'నివేదిక పంపండి',
      savedOfflineMsg: 'సేవ్ చేయబడింది, ఆన్‌లైన్ అయినప్పుడు పంపబడుతుంది',
      submittedMsg: 'నివేదిక మత్స్యశాఖకు పంపబడింది',
      listenScript:
        'రొయ్యల మరణాలు, మేత తగ్గుదల మరియు లక్షణాలను ఎంచుకోండి. ఫోటో లేదా వాయిస్ నోట్ జతచేసి నివేదిక పంపండి నొక్కండి.',
    },
    farmView: {
      title: 'ఫామ్ వివరాలు',
      sensorTrends: 'నీటి నాణ్యత గ్రాఫ్‌లు',
      recentReports: 'ఇటీవలి నివేదికలు',
      noReports: 'ఇంకా నివేదికలు లేవు.',
      queuedChip: 'ఆఫ్‌లైన్ క్యూ',
      syncedChip: 'సింక్ అయింది',
      listenScript: 'మీ చెరువు సెన్సార్ గ్రాఫ్‌లు మరియు ఇటీవలి నివేదికలు.',
    },
    officer: {
      title: 'R2 అధికారి కన్సోల్',
      subtitle: 'ప్రాంతీయ వ్యాధి ముందస్తు హెచ్చరిక',
      tabs: {
        map: 'వ్యాప్తి మ్యాప్',
        alerts: 'హెచ్చరిక వివరాలు',
        eval: 'మూల్యాంకనం',
        gap: 'గ్యాప్ పరీక్ష',
      },
      daySliderLabel: 'రోజు స్లైడర్',
      playTimeline: 'ప్లే',
      pauseTimeline: 'ఆపు',
      flaggedClusters: 'గుర్తించిన క్లస్టర్‌లు',
      clusterId: 'క్లస్టర్ ID',
      windowLabel: 'కాలపరిమితి',
      contributingFarms: 'ప్రభావిత ఫామ్‌లు',
      contributingSignals: 'సంకేతాలు',
      recommendedOfficerAction: 'అధికారి తీసుకోవాల్సిన చర్య',
      runEvaluation: 'మూల్యాంకనం నడుపు',
      runningEvaluation: 'ST-DBSCAN మూల్యాంకనం జరుగుతోంది…',
      detectionRate: 'గుర్తింపు రేటు',
      falseAlarmRate: 'తప్పుడు హెచ్చరిక రేటు',
      medianDelay: 'సగటు ఆలస్యం',
      targetPass: 'లక్ష్యం చేరింది',
      targetFail: 'లక్ష్యం కంటే తక్కువ',
      chartTitle: 'గుర్తించిన vs పంపిన వ్యాప్తి ఘటనలు',
      gapToggleLabel: 'ఆలస్య/తప్పిపోయిన నివేదికలు అనుకరించండి (30% 48గం)',
      gapStatusNormal: 'నివేదికల ప్రవాహం సాధారణంగా ఉంది',
      gapStatusActive: 'డేటా అంతరం, విశ్వసనీయత తగ్గింది — 0 తప్పుడు హెచ్చరికలు',
      gapExplanation:
        'రైతు నివేదికలు రాకపోవడాన్ని ఆక్వాసెంట్రీ ఎప్పుడూ వ్యాధి సంకేతంగా పరిగణించదు. వాటర్‌మార్కింగ్ వల్ల నెట్‌వర్క్ అంతరాయాల్లో తప్పుడు అలర్ట్‌లు రావు.',
      falseAlertsInGap: 'డేటా అంతరంలో తప్పుడు హెచ్చరికలు',
      listenScript:
        'ప్రాంతీయ రొయ్యల ఫామ్ క్లస్టర్‌లు, బహుళ-ఫామ్ సంకేతాలు మరియు ST-DBSCAN ఫలితాలను చూపే అధికారి కన్సోల్.',
    },
  },
};
