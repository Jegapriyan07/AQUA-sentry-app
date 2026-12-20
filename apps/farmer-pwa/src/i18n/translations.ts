import type { Language } from '../types/domain';

export interface Translations {
  appName: string;
  tagline: string;
  injectAnomaly: string;
  offlineBanner: string;
  onlineSyncedBanner: string;
  nav: {
    home: string;
    pond: string;
    check: string;
    result: string;
    alerts: string;
    remedies: string;
    report: string;
    farm: string;
    insights: string;
    weather: string;
    officer: string;
  };
  a11y: {
    button: string;
    title: string;
    textSize: string;
    sizeNormal: string;
    sizeLarge: string;
    sizeXLarge: string;
    contrast: string;
    contrastNormal: string;
    contrastHigh: string;
    background: string;
    bgMint: string;
    bgAqua: string;
    bgSand: string;
    bgPaper: string;
    voice: string;
    voiceHint: string;
    on: string;
    off: string;
    language: string;
    reset: string;
    done: string;
    voiceEnabledSpeech: string;
  };
  device: {
    live: string;
    connecting: string;
    selectTitle: string;
    selectHint: string;
    usbConnect: string;
    usbUnsupported: string;
    usbFailed: string;
    connectedToast: string;
    disconnected: string;
    disconnectedToast: string;
    disconnect: string;
    waitingData: string;
    changeDevice: string;
    usbLabel: string;
    registerNode: string;
    registerTitle: string;
    registerHint: string;
    nodeName: string;
    pondIdLabel: string;
    pondLabelField: string;
    createNode: string;
    cancel: string;
    nodeFormError: string;
    nodeIdTaken: string;
    nodeSaveFailed: string;
    nodeRegistered: string;
    nodeSelected: string;
    connectFailed: string;
    walkthrough: string;
  };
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
    actionsTitle: string;
    actionFeed: string;
    actionAeration: string;
    actionWater: string;
    actionReview: string;
    actionConnect: string;
    actionDone: string;
    actionOpen: string;
  };
  weather: {
    title: string;
    homeLabel: string;
    openForecast: string;
    locationDefault: string;
    useLocation: string;
    refresh: string;
    loading: string;
    unavailable: string;
    permissionError: string;
    current: string;
    forecast: string;
    today: string;
    humidity: string;
    rainfall: string;
    high: string;
    low: string;
    climate: string;
    hotAdvice: string;
    rainAdvice: string;
    stormAdvice: string;
    clearAdvice: string;
    conditions: {
      clear: string;
      mostlyClear: string;
      partlyCloudy: string;
      cloudy: string;
      fog: string;
      drizzle: string;
      rain: string;
      snow: string;
      showers: string;
      storm: string;
      changing: string;
    };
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
    advisoriesTitle: string;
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
    savedBanner: string;
    mapTitle: string;
    yourFarm: string;
    reportHere: string;
    runEvaluation: string;
    runningEvaluation: string;
    flaggedCluster: string;
    farmsAffected: string;
    noFlagged: string;
    detection: string;
    falseAlarms: string;
    location: string;
  };
  officer: {
    title: string;
    subtitle: string;
    tabs: {
      map: string;
      alerts: string;
      eval: string;
      gap: string;
      farms: string;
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
    evaluationNotRun: string;
    evaluationFailed: string;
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
    region: string;
    farmerApp: string;
    kpiClusters: string;
    kpiFlaggedFarms: string;
    kpiReporting: string;
    kpiDetection: string;
    farmsUnit: string;
    pondsUnit: string;
    mapTitle: string;
    legendHealthy: string;
    legendWatch: string;
    legendHigh: string;
    legendSilent: string;
    alertsTitle: string;
    noClusters: string;
    severityHigh: string;
    severityWatch: string;
    confidenceHigh: string;
    confidenceMedium: string;
    confidenceGap: string;
    signalMortality: string;
    signalFeeding: string;
    signalPh: string;
    signalTemperature: string;
    showOnMap: string;
    methodTitle: string;
    methodBody: string;
    paramsLabel: string;
    confusionTitle: string;
    allTargetsMet: string;
    targetsMissed: string;
    datasetNote: string;
    runGapTest: string;
    runningGapTest: string;
    gapResultTitle: string;
    gapObserved: string;
    gapExpected: string;
    gapLate: string;
    gapScenario: string;
    colFarm: string;
    colStatus: string;
    colSignals: string;
    colLastReport: string;
    statusReporting: string;
    statusSilent: string;
    statusFlagged: string;
    noReportYet: string;
    workflowTitle: string;
    workflowHint: string;
    workflowRequiresFirebase: string;
    workflowEmail: string;
    workflowPassword: string;
    workflowSignIn: string;
    workflowSignOut: string;
    workflowSignedIn: string;
    workflowCluster: string;
    workflowAssignee: string;
    workflowVisitAt: string;
    workflowAssignVisit: string;
    workflowLabResult: string;
    workflowRecordLab: string;
    workflowCloseReason: string;
    workflowCloseCase: string;
    workflowAdvisory: string;
    workflowSendAdvisory: string;
    workflowExport: string;
    workflowAudit: string;
    workflowAuditAction: string;
    workflowSuccess: string;
    workflowRecipients: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appName: 'AquaSentry',
    tagline: 'AI-Powered Shrimp Health Assistant',
    injectAnomaly: 'Test Alert',
    offlineBanner: 'Offline mode — reports saved locally & sync automatically',
    onlineSyncedBanner: 'Online — all queued reports synced',
    nav: {
      home: 'Home',
      pond: 'Pond status',
      check: 'Check shrimp',
      result: 'Health result',
      alerts: 'Nearby alerts',
      remedies: 'Remedy guide',
      report: 'Report issue',
      farm: 'Farm view',
      insights: 'Farm insights',
      weather: 'Weather outlook',
      officer: 'Officer console',
    },
    a11y: {
      button: 'Accessibility',
      title: 'Accessibility settings',
      textSize: 'Text size',
      sizeNormal: 'Normal',
      sizeLarge: 'Large',
      sizeXLarge: 'Extra large',
      contrast: 'Contrast',
      contrastNormal: 'Standard',
      contrastHigh: 'High contrast',
      background: 'Background colour',
      bgMint: 'Mint',
      bgAqua: 'Aqua',
      bgSand: 'Sand',
      bgPaper: 'White',
      voice: 'Voice announcements',
      voiceHint: 'Speaks the name of every screen and tab you open',
      on: 'On',
      off: 'Off',
      language: 'Language',
      reset: 'Reset',
      done: 'Done',
      voiceEnabledSpeech: 'Voice announcements are on',
    },
    device: {
      live: 'Live',
      connecting: 'Connecting…',
      selectTitle: 'Select sensor device',
      selectHint: 'Choose the node that reads this pond. Readings stream in live.',
      usbConnect: 'Connect USB sensor',
      usbUnsupported: 'USB sensors need Chrome or Edge',
      usbFailed: 'Could not open the USB sensor',
      connectedToast: 'Connected',
      disconnected: 'Disconnected',
      disconnectedToast: 'Sensor disconnected',
      disconnect: 'Disconnect sensor',
      waitingData: 'Waiting for data…',
      changeDevice: 'Change device',
      usbLabel: 'USB sensor node',
      registerNode: 'Create node',
      registerTitle: 'Register a sensor node',
      registerHint: 'Save a pond sensor to this device. Live readings need a connected data source.',
      nodeName: 'Node name',
      pondIdLabel: 'Pond ID',
      pondLabelField: 'Pond name',
      createNode: 'Create node',
      cancel: 'Cancel',
      nodeFormError: 'Enter a node name, pond ID and pond name.',
      nodeIdTaken: 'That pond ID is already registered on this device.',
      nodeSaveFailed: 'The node could not be saved on this device.',
      nodeRegistered: 'Node created on this device',
      nodeSelected: 'Node selected. Waiting for live sensor readings.',
      connectFailed: 'Could not connect to that sensor node.',
      walkthrough: 'App walkthrough',
    },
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
      actionsTitle: 'Today’s pond checklist',
      actionFeed: 'Check the feed tray and note feeding response',
      actionAeration: 'Confirm aerators and backup power are ready',
      actionWater: 'Check water colour and surface activity',
      actionReview: 'Review flagged water readings and contact an aquaculture officer',
      actionConnect: 'Connect a sensor and record today’s water readings',
      actionDone: 'Done',
      actionOpen: 'Mark as done',
    },
    weather: {
      title: 'Weather & climate outlook',
      homeLabel: 'Weather now',
      openForecast: 'Tap for the 5-day outlook',
      locationDefault: 'Bhimavaram, Andhra Pradesh',
      useLocation: 'Use my location',
      refresh: 'Refresh',
      loading: 'Loading local weather…',
      unavailable: 'Weather is unavailable. Check your connection and try again.',
      permissionError: 'Location was not available. Showing the farm area.',
      current: 'Current conditions',
      forecast: '5-day forecast',
      today: 'Today',
      humidity: 'Humidity',
      rainfall: 'Rain',
      high: 'High',
      low: 'Low',
      climate: 'Climate-based pond guidance',
      hotAdvice: 'Hot conditions are forecast. Check pond temperature and aeration more often.',
      rainAdvice: 'Rain is forecast. Recheck salinity and pH after heavy rain; avoid sudden water changes.',
      stormAdvice: 'Storm risk is forecast. Secure equipment, check backup power and follow local weather alerts.',
      clearAdvice: 'No strong weather warning is forecast. Continue routine pond checks.',
      conditions: {
        clear: 'Clear',
        mostlyClear: 'Mostly clear',
        partlyCloudy: 'Partly cloudy',
        cloudy: 'Cloudy',
        fog: 'Fog',
        drizzle: 'Drizzle',
        rain: 'Rain',
        snow: 'Snow',
        showers: 'Rain showers',
        storm: 'Thunderstorm',
        changing: 'Changing conditions',
      },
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
      advisoriesTitle: 'Officer advisories',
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
      voiceFillBtn: 'Speak to Fill the Form',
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
      listenScript:
        'Viewing your farm map, pond sensor trends and recent farmer reports. Tap Run evaluation to flag outbreak clusters on the map.',
      savedBanner: 'Report saved with your farm location',
      mapTitle: 'Farm Map',
      yourFarm: 'Your farm',
      reportHere: 'Report location',
      runEvaluation: 'Run evaluation',
      runningEvaluation: 'Running…',
      flaggedCluster: 'Flagged cluster',
      farmsAffected: 'farms affected',
      noFlagged: 'No outbreak cluster flagged',
      detection: 'Detection',
      falseAlarms: 'False alarms',
      location: 'Location',
    },
    officer: {
      title: 'R2 Officer Console',
      subtitle: 'Regional Cluster Early Warning',
      tabs: {
        map: 'Outbreaks',
        alerts: 'Alerts',
        eval: 'Evaluation',
        gap: 'Gap Test',
        farms: 'Farms',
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
      evaluationNotRun: 'Not evaluated yet',
      evaluationFailed: 'Evaluation failed',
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
      region: 'West Godavari, Andhra Pradesh',
      farmerApp: 'Farmer app',
      kpiClusters: 'Active clusters',
      kpiFlaggedFarms: 'Farms with abnormal signals',
      kpiReporting: 'Farms reporting',
      kpiDetection: 'Detection rate',
      farmsUnit: 'farms',
      pondsUnit: 'ponds',
      mapTitle: 'Outbreak map',
      legendHealthy: 'Normal',
      legendWatch: 'Watch',
      legendHigh: 'In outbreak cluster',
      legendSilent: 'No recent report',
      alertsTitle: 'Outbreak alerts',
      noClusters: 'No clusters flagged on this day. Move the timeline to D10–D14.',
      severityHigh: 'High',
      severityWatch: 'Watch',
      confidenceHigh: 'High confidence',
      confidenceMedium: 'Medium confidence',
      confidenceGap: 'Reduced confidence — reporting gap',
      signalMortality: 'Mortality rising',
      signalFeeding: 'Feeding drop',
      signalPh: 'pH drift',
      signalTemperature: 'Temperature anomaly',
      showOnMap: 'Show on map',
      methodTitle: 'How detection works',
      methodBody:
        'ST-DBSCAN groups abnormal farm reports that are close in space (haversine km) and in time (hours). A cluster needs at least 3 distinct farms and a mortality signal. Missing reports are never counted as evidence.',
      paramsLabel: 'Parameters',
      confusionTitle: 'Confusion matrix',
      allTargetsMet: 'All targets met: ≥ 85% detection, ≤ 10% false alarms',
      targetsMissed: 'One or more targets missed',
      datasetNote: 'Evaluation dataset: 40 farms, 14 days, outbreak and clean-control scenarios',
      runGapTest: 'Run gap evaluation',
      runningGapTest: 'Replaying with missing and late reports…',
      gapResultTitle: 'Result with missing & late reports',
      gapObserved: 'Observed reporting',
      gapExpected: 'Expected reporting',
      gapLate: 'Late reports buffered',
      gapScenario: '30% of farms silent for the last 48 h and all reports arriving 12 h late',
      colFarm: 'Farm',
      colStatus: 'Status',
      colSignals: 'Signals',
      colLastReport: 'Last report',
      statusReporting: 'Reporting',
      statusSilent: 'Silent',
      statusFlagged: 'Flagged',
      noReportYet: 'No report',
      workflowTitle: 'Investigator workflow',
      workflowHint: 'Manage cases and advisories according to your signed-in role.',
      workflowRequiresFirebase: 'Connect Firebase Auth and Functions to use role-protected investigator actions.',
      workflowEmail: 'Officer email',
      workflowPassword: 'Password',
      workflowSignIn: 'Sign in',
      workflowSignOut: 'Sign out',
      workflowSignedIn: 'Signed in as',
      workflowCluster: 'Outbreak cluster',
      workflowAssignee: 'Assigned officer',
      workflowVisitAt: 'Visit date and time',
      workflowAssignVisit: 'Assign visit',
      workflowLabResult: 'Lab result',
      workflowRecordLab: 'Record lab result',
      workflowCloseReason: 'Case close note',
      workflowCloseCase: 'Close case',
      workflowAdvisory: 'Advisory in Telugu',
      workflowSendAdvisory: 'Send to farms within 5 km',
      workflowExport: 'Export case history CSV',
      workflowAudit: 'Load admin audit log',
      workflowAuditAction: 'Recent audited actions',
      workflowSuccess: 'Action completed and audit event recorded.',
      workflowRecipients: 'registered farms notified',
    },
  },
  te: {
    appName: 'ఆక్వాసెంట్రీ',
    tagline: 'AI ఆధారిత రొయ్యల ఆరోగ్య సహాయకుడు',
    injectAnomaly: 'టెస్ట్ హెచ్చరిక',
    offlineBanner: 'ఆఫ్‌లైన్ మోడ్ — నివేదికలు సేవ్ అయ్యాయి, నెట్‌వర్క్ రాగానే పంపబడతాయి',
    onlineSyncedBanner: 'ఆన్‌లైన్ — అన్ని నివేదికలు పంపబడ్డాయి',
    nav: {
      home: 'హోమ్',
      pond: 'చెరువు స్థితి',
      check: 'రొయ్య పరీక్ష',
      result: 'ఆరోగ్య ఫలితం',
      alerts: 'సమీప హెచ్చరికలు',
      remedies: 'నివారణ మార్గం',
      report: 'సమస్య నివేదించు',
      farm: 'ఫామ్ వివరాలు',
      insights: 'పొలం సమాచారం',
      weather: 'వాతావరణ అంచనా',
      officer: 'అధికారి కన్సోల్',
    },
    a11y: {
      button: 'అందుబాటు',
      title: 'అందుబాటు సెట్టింగ్‌లు',
      textSize: 'అక్షరాల పరిమాణం',
      sizeNormal: 'సాధారణం',
      sizeLarge: 'పెద్దది',
      sizeXLarge: 'చాలా పెద్దది',
      contrast: 'కాంట్రాస్ట్',
      contrastNormal: 'సాధారణం',
      contrastHigh: 'అధిక కాంట్రాస్ట్',
      background: 'నేపథ్య రంగు',
      bgMint: 'పుదీనా',
      bgAqua: 'ఆక్వా',
      bgSand: 'ఇసుక',
      bgPaper: 'తెలుపు',
      voice: 'వాయిస్ ప్రకటనలు',
      voiceHint: 'మీరు తెరిచే ప్రతి స్క్రీన్ మరియు ట్యాబ్ పేరు చదివి వినిపిస్తుంది',
      on: 'ఆన్',
      off: 'ఆఫ్',
      language: 'భాష',
      reset: 'రీసెట్',
      done: 'పూర్తయింది',
      voiceEnabledSpeech: 'వాయిస్ ప్రకటనలు ఆన్ అయ్యాయి',
    },
    device: {
      live: 'లైవ్',
      connecting: 'కనెక్ట్ అవుతోంది…',
      selectTitle: 'సెన్సార్ పరికరం ఎంచుకోండి',
      selectHint: 'ఈ చెరువును చదివే నోడ్‌ను ఎంచుకోండి. రీడింగ్‌లు లైవ్‌గా వస్తాయి.',
      usbConnect: 'USB సెన్సార్ కనెక్ట్ చేయండి',
      usbUnsupported: 'USB సెన్సార్‌కు Chrome లేదా Edge అవసరం',
      usbFailed: 'USB సెన్సార్ తెరవలేకపోయాము',
      connectedToast: 'కనెక్ట్ అయింది',
      disconnected: 'డిస్‌కనెక్ట్',
      disconnectedToast: 'సెన్సార్ డిస్‌కనెక్ట్ అయింది',
      disconnect: 'సెన్సార్ డిస్‌కనెక్ట్ చేయి',
      waitingData: 'డేటా కోసం వేచి ఉంది…',
      changeDevice: 'పరికరం మార్చండి',
      usbLabel: 'USB సెన్సార్ నోడ్',
      registerNode: 'నోడ్ సృష్టించండి',
      registerTitle: 'సెన్సార్ నోడ్ నమోదు',
      registerHint: 'ఈ పరికరంలో చెరువు సెన్సార్‌ను సేవ్ చేయండి. లైవ్ రీడింగ్‌లకు డేటా కనెక్షన్ అవసరం.',
      nodeName: 'నోడ్ పేరు',
      pondIdLabel: 'చెరువు ID',
      pondLabelField: 'చెరువు పేరు',
      createNode: 'నోడ్ సృష్టించండి',
      cancel: 'రద్దు చేయండి',
      nodeFormError: 'నోడ్ పేరు, చెరువు ID, చెరువు పేరు నమోదు చేయండి.',
      nodeIdTaken: 'ఈ చెరువు ID ఇప్పటికే ఈ పరికరంలో నమోదైంది.',
      nodeSaveFailed: 'ఈ పరికరంలో నోడ్‌ను సేవ్ చేయలేకపోయాము.',
      nodeRegistered: 'ఈ పరికరంలో నోడ్ సృష్టించబడింది',
      nodeSelected: 'నోడ్ ఎంచుకున్నారు. లైవ్ సెన్సర్ రీడింగ్‌ల కోసం వేచి ఉంది.',
      connectFailed: 'ఆ సెన్సార్ నోడ్‌కు కనెక్ట్ కాలేకపోయాము.',
      walkthrough: 'యాప్ మార్గదర్శకం',
    },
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
      actionsTitle: 'ఈరోజు చెరువు పనుల జాబితా',
      actionFeed: 'ఫీడ్ ట్రే, రొయ్యల తినే విధానాన్ని తనిఖీ చేయండి',
      actionAeration: 'ఎరేటర్లు, బ్యాకప్ విద్యుత్ సిద్ధంగా ఉన్నాయో చూడండి',
      actionWater: 'నీటి రంగు, ఉపరితల కదలికను గమనించండి',
      actionReview: 'హెచ్చరిక రీడింగ్‌లను పరిశీలించి ఆక్వాకల్చర్ అధికారిని సంప్రదించండి',
      actionConnect: 'సెన్సర్ కనెక్ట్ చేసి ఈరోజు నీటి రీడింగ్‌లు నమోదు చేయండి',
      actionDone: 'పూర్తయింది',
      actionOpen: 'పూర్తయినట్లు గుర్తించండి',
    },
    weather: {
      title: 'వాతావరణం & వాతావరణ అంచనా',
      homeLabel: 'ప్రస్తుత వాతావరణం',
      openForecast: '5 రోజుల అంచనాకు నొక్కండి',
      locationDefault: 'భీమవరం, ఆంధ్రప్రదేశ్',
      useLocation: 'నా లొకేషన్ వాడండి',
      refresh: 'రిఫ్రెష్',
      loading: 'స్థానిక వాతావరణం లోడ్ అవుతోంది…',
      unavailable: 'వాతావరణ సమాచారం లేదు. ఇంటర్నెట్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
      permissionError: 'లొకేషన్ అందుబాటులో లేదు. పొలం ప్రాంతాన్ని చూపిస్తున్నాం.',
      current: 'ప్రస్తుత పరిస్థితులు',
      forecast: '5 రోజుల అంచనా',
      today: 'ఈ రోజు',
      humidity: 'తేమ',
      rainfall: 'వర్షం',
      high: 'గరిష్ఠం',
      low: 'కనిష్ఠం',
      climate: 'వాతావరణం ఆధారిత చెరువు సూచన',
      hotAdvice: 'వేడి పరిస్థితులు ఉండవచ్చు. చెరువు ఉష్ణోగ్రత, ఎరేటర్లను తరచుగా తనిఖీ చేయండి.',
      rainAdvice: 'వర్ష సూచన ఉంది. భారీ వర్షం తర్వాత లవణీయత, pH తనిఖీ చేయండి; నీటిని ఒక్కసారిగా మార్చవద్దు.',
      stormAdvice: 'తుఫాను అవకాశం ఉంది. పరికరాలను భద్రపరచండి, బ్యాకప్ విద్యుత్ తనిఖీ చేసి స్థానిక హెచ్చరికలు పాటించండి.',
      clearAdvice: 'పెద్ద వాతావరణ హెచ్చరిక లేదు. సాధారణ చెరువు తనిఖీలు కొనసాగించండి.',
      conditions: {
        clear: 'ఆకాశం నిర్మలం',
        mostlyClear: 'దాదాపు నిర్మలం',
        partlyCloudy: 'కొన్ని మేఘాలు',
        cloudy: 'మేఘావృతం',
        fog: 'పొగమంచు',
        drizzle: 'చిరుజల్లు',
        rain: 'వర్షం',
        snow: 'మంచు',
        showers: 'వర్షపు జల్లులు',
        storm: 'ఉరుములతో కూడిన వర్షం',
        changing: 'మారుతున్న వాతావరణం',
      },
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
      advisoriesTitle: 'అధికారి సూచనలు',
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
      voiceFillBtn: 'మాట్లాడి ఫారమ్ నింపండి',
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
      listenScript:
        'మీ పొలం మ్యాప్, చెరువు సెన్సార్ గ్రాఫ్‌లు మరియు ఇటీవలి నివేదికలు. మ్యాప్‌లో వ్యాప్తి క్లస్టర్లను చూడటానికి మూల్యాంకనం నడపండి నొక్కండి.',
      savedBanner: 'మీ పొలం స్థానంతో నివేదిక సేవ్ అయింది',
      mapTitle: 'పొలం మ్యాప్',
      yourFarm: 'మీ పొలం',
      reportHere: 'నివేదిక స్థానం',
      runEvaluation: 'మూల్యాంకనం నడపండి',
      runningEvaluation: 'నడుస్తోంది…',
      flaggedCluster: 'గుర్తించిన క్లస్టర్',
      farmsAffected: 'పొలాలు ప్రభావితం',
      noFlagged: 'వ్యాప్తి క్లస్టర్ ఏదీ గుర్తించలేదు',
      detection: 'గుర్తింపు',
      falseAlarms: 'తప్పుడు హెచ్చరికలు',
      location: 'స్థానం',
    },
    officer: {
      title: 'R2 అధికారి కన్సోల్',
      subtitle: 'ప్రాంతీయ వ్యాధి ముందస్తు హెచ్చరిక',
      tabs: {
        map: 'వ్యాప్తి మ్యాప్',
        alerts: 'హెచ్చరిక వివరాలు',
        eval: 'మూల్యాంకనం',
        gap: 'గ్యాప్ పరీక్ష',
        farms: 'ఫామ్‌లు',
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
      evaluationNotRun: 'ఇంకా మూల్యాంకనం కాలేదు',
      evaluationFailed: 'మూల్యాంకనం విఫలమైంది',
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
      region: 'పశ్చిమ గోదావరి, ఆంధ్రప్రదేశ్',
      farmerApp: 'రైతు యాప్',
      kpiClusters: 'క్రియాశీల క్లస్టర్‌లు',
      kpiFlaggedFarms: 'అసాధారణ సంకేతాల ఫామ్‌లు',
      kpiReporting: 'నివేదిస్తున్న ఫామ్‌లు',
      kpiDetection: 'గుర్తింపు రేటు',
      farmsUnit: 'ఫామ్‌లు',
      pondsUnit: 'చెరువులు',
      mapTitle: 'వ్యాప్తి మ్యాప్',
      legendHealthy: 'సాధారణం',
      legendWatch: 'పరిశీలన',
      legendHigh: 'వ్యాప్తి క్లస్టర్‌లో',
      legendSilent: 'ఇటీవల నివేదిక లేదు',
      alertsTitle: 'వ్యాప్తి హెచ్చరికలు',
      noClusters: 'ఈ రోజు క్లస్టర్‌లు లేవు. టైమ్‌లైన్‌ను D10–D14కు జరపండి.',
      severityHigh: 'అధికం',
      severityWatch: 'పరిశీలన',
      confidenceHigh: 'అధిక విశ్వసనీయత',
      confidenceMedium: 'మధ్యస్థ విశ్వసనీయత',
      confidenceGap: 'తగ్గిన విశ్వసనీయత — నివేదికల అంతరం',
      signalMortality: 'మరణాలు పెరుగుతున్నాయి',
      signalFeeding: 'మేత తగ్గుదల',
      signalPh: 'pH మార్పు',
      signalTemperature: 'ఉష్ణోగ్రత అసాధారణం',
      showOnMap: 'మ్యాప్‌లో చూపు',
      methodTitle: 'గుర్తింపు ఎలా పనిచేస్తుంది',
      methodBody:
        'ST-DBSCAN దూరం (కి.మీ) మరియు సమయం (గంటలు) పరంగా దగ్గరగా ఉన్న అసాధారణ ఫామ్ నివేదికలను సమూహపరుస్తుంది. క్లస్టర్‌కు కనీసం 3 వేర్వేరు ఫామ్‌లు మరియు మరణాల సంకేతం అవసరం. నివేదికలు రాకపోవడం ఎప్పుడూ సాక్ష్యంగా లెక్కించబడదు.',
      paramsLabel: 'పారామితులు',
      confusionTitle: 'కన్ఫ్యూజన్ మ్యాట్రిక్స్',
      allTargetsMet: 'అన్ని లక్ష్యాలు చేరాయి: ≥ 85% గుర్తింపు, ≤ 10% తప్పుడు హెచ్చరికలు',
      targetsMissed: 'ఒకటి లేదా అంతకంటే ఎక్కువ లక్ష్యాలు చేరలేదు',
      datasetNote: 'మూల్యాంకన డేటా: 40 ఫామ్‌లు, 14 రోజులు, వ్యాప్తి మరియు సాధారణ నియంత్రణ దృశ్యాలు',
      runGapTest: 'గ్యాప్ మూల్యాంకనం నడపండి',
      runningGapTest: 'తప్పిపోయిన, ఆలస్య నివేదికలతో పరీక్షిస్తోంది…',
      gapResultTitle: 'తప్పిపోయిన & ఆలస్య నివేదికలతో ఫలితం',
      gapObserved: 'గమనించిన నివేదికలు',
      gapExpected: 'ఆశించిన నివేదికలు',
      gapLate: 'బఫర్ చేసిన ఆలస్య నివేదికలు',
      gapScenario: 'చివరి 48 గంటలు 30% ఫామ్‌లు మౌనం, అన్ని నివేదికలు 12 గంటలు ఆలస్యం',
      colFarm: 'ఫామ్',
      colStatus: 'స్థితి',
      colSignals: 'సంకేతాలు',
      colLastReport: 'చివరి నివేదిక',
      statusReporting: 'నివేదిస్తోంది',
      statusSilent: 'మౌనం',
      statusFlagged: 'గుర్తించబడింది',
      noReportYet: 'నివేదిక లేదు',
      workflowTitle: 'దర్యాప్తు కార్యప్రవాహం',
      workflowHint: 'మీ సైన్-ఇన్ పాత్రకు అనుగుణంగా కేసులు, సూచనలను నిర్వహించండి.',
      workflowRequiresFirebase: 'పాత్ర ఆధారిత దర్యాప్తు చర్యల కోసం Firebase Auth మరియు Functions కనెక్ట్ చేయండి.',
      workflowEmail: 'అధికారి ఇమెయిల్',
      workflowPassword: 'పాస్‌వర్డ్',
      workflowSignIn: 'సైన్ ఇన్',
      workflowSignOut: 'సైన్ అవుట్',
      workflowSignedIn: 'సైన్ ఇన్ చేసిన పాత్ర',
      workflowCluster: 'వ్యాప్తి క్లస్టర్',
      workflowAssignee: 'కేటాయించిన అధికారి',
      workflowVisitAt: 'సందర్శన తేదీ మరియు సమయం',
      workflowAssignVisit: 'సందర్శన కేటాయించండి',
      workflowLabResult: 'ల్యాబ్ ఫలితం',
      workflowRecordLab: 'ల్యాబ్ ఫలితాన్ని నమోదు చేయండి',
      workflowCloseReason: 'కేసు ముగింపు గమనిక',
      workflowCloseCase: 'కేసును ముగించండి',
      workflowAdvisory: 'తెలుగులో సూచన',
      workflowSendAdvisory: '5 కి.మీ.లోని ఫామ్‌లకు పంపండి',
      workflowExport: 'కేసు చరిత్ర CSV ఎగుమతి',
      workflowAudit: 'అడ్మిన్ ఆడిట్ లాగ్ తెరవండి',
      workflowAuditAction: 'ఇటీవలి ఆడిట్ చర్యలు',
      workflowSuccess: 'చర్య పూర్తయింది, ఆడిట్ నమోదు చేయబడింది.',
      workflowRecipients: 'నమోదైన ఫామ్‌లకు పంపబడింది',
    },
  },
  hi: {
    appName: 'एक्वासेंट्री',
    tagline: 'AI आधारित झींगा स्वास्थ्य सहायक',
    injectAnomaly: 'टेस्ट चेतावनी',
    offlineBanner: 'ऑफ़लाइन मोड — रिपोर्ट सुरक्षित हैं, नेटवर्क आते ही अपने-आप भेजी जाएँगी',
    onlineSyncedBanner: 'ऑनलाइन — सभी रिपोर्ट भेज दी गईं',
    nav: {
      home: 'होम',
      pond: 'तालाब की स्थिति',
      check: 'झींगा जाँच',
      result: 'स्वास्थ्य परिणाम',
      alerts: 'आस-पास की चेतावनियाँ',
      remedies: 'उपचार मार्गदर्शिका',
      report: 'समस्या दर्ज करें',
      farm: 'फार्म दृश्य',
      insights: 'खेत की जानकारी',
      weather: 'मौसम का पूर्वानुमान',
      officer: 'अधिकारी कंसोल',
    },
    a11y: {
      button: 'सुलभता',
      title: 'सुलभता सेटिंग्स',
      textSize: 'अक्षर का आकार',
      sizeNormal: 'सामान्य',
      sizeLarge: 'बड़ा',
      sizeXLarge: 'बहुत बड़ा',
      contrast: 'कंट्रास्ट',
      contrastNormal: 'सामान्य',
      contrastHigh: 'उच्च कंट्रास्ट',
      background: 'पृष्ठभूमि का रंग',
      bgMint: 'पुदीना',
      bgAqua: 'एक्वा',
      bgSand: 'रेत',
      bgPaper: 'सफ़ेद',
      voice: 'आवाज़ घोषणाएँ',
      voiceHint: 'आप जो भी स्क्रीन या टैब खोलते हैं, उसका नाम बोलकर बताता है',
      on: 'चालू',
      off: 'बंद',
      language: 'भाषा',
      reset: 'रीसेट',
      done: 'हो गया',
      voiceEnabledSpeech: 'आवाज़ घोषणाएँ चालू हैं',
    },
    device: {
      live: 'लाइव',
      connecting: 'कनेक्ट हो रहा है…',
      selectTitle: 'सेंसर डिवाइस चुनें',
      selectHint: 'इस तालाब को पढ़ने वाला नोड चुनें। रीडिंग लाइव आती रहेगी।',
      usbConnect: 'USB सेंसर कनेक्ट करें',
      usbUnsupported: 'USB सेंसर के लिए Chrome या Edge चाहिए',
      usbFailed: 'USB सेंसर नहीं खुल सका',
      connectedToast: 'कनेक्ट हो गया',
      disconnected: 'डिस्कनेक्ट',
      disconnectedToast: 'सेंसर डिस्कनेक्ट हो गया',
      disconnect: 'सेंसर डिस्कनेक्ट करें',
      waitingData: 'डेटा की प्रतीक्षा…',
      changeDevice: 'डिवाइस बदलें',
      usbLabel: 'USB सेंसर नोड',
      registerNode: 'नोड बनाएँ',
      registerTitle: 'सेंसर नोड दर्ज करें',
      registerHint: 'इस डिवाइस पर तालाब सेंसर सहेजें। लाइव रीडिंग के लिए डेटा कनेक्शन ज़रूरी है।',
      nodeName: 'नोड का नाम',
      pondIdLabel: 'तालाब ID',
      pondLabelField: 'तालाब का नाम',
      createNode: 'नोड बनाएँ',
      cancel: 'रद्द करें',
      nodeFormError: 'नोड का नाम, तालाब ID और तालाब का नाम भरें।',
      nodeIdTaken: 'यह तालाब ID इस डिवाइस पर पहले से दर्ज है।',
      nodeSaveFailed: 'नोड इस डिवाइस पर सहेजा नहीं जा सका।',
      nodeRegistered: 'इस डिवाइस पर नोड बनाया गया',
      nodeSelected: 'नोड चुना गया। लाइव सेंसर रीडिंग की प्रतीक्षा है।',
      connectFailed: 'उस सेंसर नोड से कनेक्ट नहीं हो सका।',
      walkthrough: 'ऐप परिचय',
    },
    common: {
      back: 'वापस',
      listen: 'सुनें',
      stopListening: 'रोकें',
      justNow: 'अभी-अभी',
      lastUpdated: 'अंतिम अपडेट',
      viewDetails: 'विवरण देखें',
      close: 'बंद करें',
      save: 'सहेजें',
      loading: 'लोड हो रहा है...',
      confirmExpert: 'कृपया किसी विशेषज्ञ या लैब जाँच से पुष्टि करें।',
      simulated: 'सिमुलेटेड',
      farmerMode: 'किसान ऐप',
      officerConsole: 'अधिकारी कंसोल',
    },
    home: {
      tapAndSpeak: 'दबाकर बोलें',
      tapAndSpeakSub: 'मैं आपके तालाब में मदद करूँगा',
      listeningNow: 'सुन रहा हूँ… "तालाब की स्थिति", "झींगा जाँच" या "रिपोर्ट" कहें',
      voiceNotSupported: 'आवाज़ पहचान यहाँ उपलब्ध नहीं है — नीचे दिए बटन दबाएँ।',
      tiles: {
        pondStatus: 'तालाब की स्थिति',
        checkShrimp: 'झींगा जाँच',
        nearbyAlerts: 'आस-पास की चेतावनियाँ',
        remedyGuide: 'उपचार मार्गदर्शिका',
        reportIssue: 'समस्या दर्ज करें',
        farmTrends: 'फार्म दृश्य',
      },
      languageLabel: 'हिन्दी',
      listenScript:
        'एक्वासेंट्री में आपका स्वागत है। बोलने के लिए माइक दबाएँ, या तालाब की स्थिति, झींगा जाँच, आस-पास की चेतावनियाँ या उपचार मार्गदर्शिका चुनें।',
    },
    pondStatus: {
      title: 'तालाब की स्थिति',
      healthyTitle: 'तालाब स्वस्थ है',
      healthySub: 'सभी मान सुरक्षित सीमा में हैं',
      watchTitle: 'तालाब निगरानी में है',
      watchSub: 'कुछ मान सीमा के पास जा रहे हैं',
      highTitle: 'उच्च जोखिम चेतावनी',
      highSub: 'पानी के मान सुरक्षित सीमा से बाहर हैं',
      temperature: 'तापमान',
      ph: 'pH मान',
      tds: 'TDS',
      salinity: 'खारापन',
      listenToSummary: 'सारांश सुनें',
      trend24h: '24 घं',
      trend7d: '7 दिन',
      safeRangeLabel: 'सुरक्षित सीमा',
      tapCardHint: 'ग्राफ़ देखने के लिए किसी भी कार्ड को दबाएँ',
      actionsTitle: 'आज के तालाब के काम',
      actionFeed: 'फ़ीड ट्रे जाँचें और खाने की प्रतिक्रिया लिखें',
      actionAeration: 'एरेटर और बैकअप बिजली की तैयारी जाँचें',
      actionWater: 'पानी का रंग और सतह की गतिविधि जाँचें',
      actionReview: 'चेतावनी वाले मान देखें और जलीय-कृषि अधिकारी से संपर्क करें',
      actionConnect: 'सेंसर जोड़ें और आज की पानी की रीडिंग दर्ज करें',
      actionDone: 'पूरा हुआ',
      actionOpen: 'पूरा चिह्नित करें',
    },
    weather: {
      title: 'मौसम और जलवायु पूर्वानुमान',
      homeLabel: 'अभी का मौसम',
      openForecast: '5-दिन का पूर्वानुमान देखें',
      locationDefault: 'भीमावरम, आंध्र प्रदेश',
      useLocation: 'मेरी लोकेशन इस्तेमाल करें',
      refresh: 'रीफ़्रेश करें',
      loading: 'स्थानीय मौसम लोड हो रहा है…',
      unavailable: 'मौसम उपलब्ध नहीं है। इंटरनेट जाँचकर फिर कोशिश करें।',
      permissionError: 'लोकेशन उपलब्ध नहीं है। खेत का क्षेत्र दिखा रहे हैं।',
      current: 'अभी की स्थिति',
      forecast: '5-दिन का पूर्वानुमान',
      today: 'आज',
      humidity: 'नमी',
      rainfall: 'बारिश',
      high: 'अधिकतम',
      low: 'न्यूनतम',
      climate: 'मौसम के अनुसार तालाब सलाह',
      hotAdvice: 'गर्मी की संभावना है। तालाब का तापमान और वातन अधिक बार जाँचें।',
      rainAdvice: 'बारिश की संभावना है। तेज़ बारिश के बाद लवणता और pH जाँचें; पानी में अचानक बदलाव न करें।',
      stormAdvice: 'तूफ़ान की संभावना है। उपकरण सुरक्षित रखें, बैकअप बिजली जाँचें और स्थानीय चेतावनी मानें।',
      clearAdvice: 'कोई बड़ा मौसम जोखिम नहीं दिख रहा। नियमित तालाब जाँच जारी रखें।',
      conditions: {
        clear: 'साफ़',
        mostlyClear: 'अधिकतर साफ़',
        partlyCloudy: 'आंशिक बादल',
        cloudy: 'बादल',
        fog: 'कोहरा',
        drizzle: 'बूंदाबांदी',
        rain: 'बारिश',
        snow: 'बर्फ़',
        showers: 'बारिश की बौछार',
        storm: 'आंधी-तूफ़ान',
        changing: 'बदलता मौसम',
      },
    },
    checkShrimp: {
      title: 'झींगा स्वास्थ्य जाँच',
      instruction: 'तालाब के झींगे की साफ़ फ़ोटो लें',
      takePhoto: 'फ़ोटो लें',
      uploadGallery: 'गैलरी',
      useSample: 'डेमो फ़ोटो',
      retake: 'दोबारा लें',
      analyzeNow: 'जोखिम जाँचें',
      voiceGuide: 'आवाज़ गाइड',
      cameraError: 'कैमरा उपलब्ध नहीं है। गैलरी या डेमो फ़ोटो इस्तेमाल करें।',
      voiceGuideScript:
        'झींगे को साफ़ ट्रे या हथेली पर रखें, अच्छी रोशनी में फ़ोन स्थिर पकड़ें और हरा कैमरा बटन दबाएँ।',
      compressing: 'फ़ोटो तैयार हो रही है…',
    },
    healthResult: {
      title: 'स्वास्थ्य परिणाम',
      bannerHigh: 'रोग का जोखिम मिला',
      bannerWatch: 'मध्यम तनाव — निगरानी',
      bannerHealthy: 'रोग का कम जोखिम',
      possiblePrefix: 'संभावित:',
      riskLevelLabel: 'जोखिम स्तर:',
      riskHigh: 'उच्च',
      riskWatch: 'मध्यम',
      riskHealthy: 'कम',
      whyTitle: 'क्यों?',
      listenToDetails: 'विवरण सुनें',
      openRemedies: 'उपचार के कदम देखें',
      reportToOfficer: 'तालाब रिपोर्ट भेजें',
    },
    nearbyAlerts: {
      title: 'आस-पास के फार्म की चेतावनियाँ',
      inYourArea: 'आपके क्षेत्र में (10 किमी)',
      highRiskFarms: 'उच्च जोखिम फार्म',
      underWatch: 'निगरानी में',
      noRisk: 'कोई जोखिम नहीं',
      yourPond: 'आपका तालाब',
      clusterDetailsTitle: 'सक्रिय जोखिम क्लस्टर (10 किमी)',
      farmsAffected: 'फार्म',
      signalsLabel: 'संकेत',
      listenScriptPrefix: 'आपके 10 किलोमीटर के क्षेत्र में:',
      advisoriesTitle: 'अधिकारी की सलाह',
    },
    remedyGuide: {
      title: 'उपचार मार्गदर्शिका',
      recommendedTitle: 'सुझाए गए कदम',
      basedOnRisk: '(जोखिम के आधार पर)',
      listenToSteps: 'कदम सुनें',
      completedCount: 'पूरे हुए',
    },
    report: {
      title: 'तालाब की समस्या दर्ज करें',
      voiceFillBtn: 'बोलकर फ़ॉर्म भरें',
      voiceFillListening: 'सुन रहा हूँ… मृत्यु, चारा या लक्षण बताएँ',
      voiceFillHint: 'या नीचे के आइकन हाथ से दबाएँ',
      mortalityLabel: 'झींगा मृत्यु',
      mortalityNone: 'नहीं',
      mortalityFew: 'कुछ',
      mortalityMany: 'बहुत',
      mortalityCountLabel: 'अनुमानित मृत संख्या',
      feedingLabel: 'चारा खाने का स्तर',
      feedingNormal: 'सामान्य',
      feedingSlightlyLess: 'थोड़ा कम',
      feedingMuchLess: 'बहुत कम',
      signsLabel: 'दिखे लक्षण',
      signs: {
        white_spots: 'सफ़ेद धब्बे',
        red_body: 'लाल शरीर',
        loose_shell: 'ढीला खोल',
        surface_swimming: 'सतह पर तैरना',
        empty_gut: 'खाली आँत',
        black_gills: 'काले गलफड़े',
      },
      attachPhoto: 'फ़ोटो जोड़ें',
      recordVoice: 'वॉइस नोट रिकॉर्ड करें',
      stopRecording: 'रिकॉर्डिंग रोकें',
      playVoice: 'वॉइस नोट सुनें',
      gpsAttached: 'GPS और तालाब ID जुड़ा है',
      submitBtn: 'रिपोर्ट भेजें',
      savedOfflineMsg: 'सहेजा गया, ऑनलाइन होने पर भेजा जाएगा',
      submittedMsg: 'रिपोर्ट मत्स्य नेटवर्क को भेज दी गई',
      listenScript:
        'झींगा मृत्यु, चारे में बदलाव और दिखने वाले लक्षण चुनें। फ़ोटो जोड़ सकते हैं या वॉइस नोट रिकॉर्ड कर सकते हैं, फिर रिपोर्ट भेजें दबाएँ।',
    },
    farmView: {
      title: 'फार्म दृश्य',
      sensorTrends: 'पानी की गुणवत्ता के रुझान',
      recentReports: 'हाल की रिपोर्ट',
      noReports: 'अभी तक कोई रिपोर्ट नहीं।',
      queuedChip: 'ऑफ़लाइन कतार में',
      syncedChip: 'सिंक हो गया',
      listenScript:
        'आपके फार्म का नक्शा, तालाब के सेंसर रुझान और हाल की किसान रिपोर्ट। नक्शे पर प्रकोप क्लस्टर देखने के लिए मूल्यांकन चलाएँ दबाएँ।',
      savedBanner: 'रिपोर्ट आपके फार्म की लोकेशन के साथ सहेजी गई',
      mapTitle: 'फार्म नक्शा',
      yourFarm: 'आपका फार्म',
      reportHere: 'रिपोर्ट की लोकेशन',
      runEvaluation: 'मूल्यांकन चलाएँ',
      runningEvaluation: 'चल रहा है…',
      flaggedCluster: 'चिह्नित क्लस्टर',
      farmsAffected: 'फार्म प्रभावित',
      noFlagged: 'कोई प्रकोप क्लस्टर चिह्नित नहीं',
      detection: 'पहचान दर',
      falseAlarms: 'झूठे अलर्ट',
      location: 'लोकेशन',
    },
    officer: {
      title: 'R2 अधिकारी कंसोल',
      subtitle: 'क्षेत्रीय प्रकोप पूर्व-चेतावनी',
      tabs: {
        map: 'प्रकोप',
        alerts: 'चेतावनियाँ',
        eval: 'मूल्यांकन',
        gap: 'गैप जाँच',
        farms: 'फार्म',
      },
      daySliderLabel: 'टाइमलाइन दिन',
      playTimeline: 'चलाएँ',
      pauseTimeline: 'रोकें',
      flaggedClusters: 'चिह्नित क्लस्टर',
      clusterId: 'क्लस्टर ID',
      windowLabel: 'अवधि',
      contributingFarms: 'योगदान देने वाले फार्म',
      contributingSignals: 'योगदान देने वाले संकेत',
      recommendedOfficerAction: 'अधिकारी के लिए सुझाई कार्रवाई',
      runEvaluation: 'मूल्यांकन चलाएँ',
      runningEvaluation: 'ST-DBSCAN मूल्यांकन चल रहा है…',
      evaluationNotRun: 'अभी मूल्यांकन नहीं हुआ',
      evaluationFailed: 'मूल्यांकन विफल हुआ',
      detectionRate: 'पहचान दर',
      falseAlarmRate: 'झूठी चेतावनी दर',
      medianDelay: 'औसत पहचान विलंब',
      targetPass: 'लक्ष्य पूरा',
      targetFail: 'लक्ष्य से कम',
      chartTitle: 'प्रकोप शुरू होने के बाद घंटों में पहचान बनाम डाले गए प्रकोप',
      gapToggleLabel: 'गायब/देर से आई रिपोर्ट का अनुकरण करें (30% फार्म 48 घंटे)',
      gapStatusNormal: 'रिपोर्टिंग सामान्य है',
      gapStatusActive: 'डेटा अंतराल, भरोसा घटा — 0 झूठी चेतावनी',
      gapExplanation:
        'एक्वासेंट्री गायब किसान रिपोर्ट को कभी रोग का संकेत नहीं मानता। देर से आने वाली रिपोर्ट के बफ़र और हर फार्म की रिपोर्टिंग दर से नेटवर्क बाधा में झूठे प्रकोप क्लस्टर नहीं बनते।',
      falseAlertsInGap: 'अंतराल के दौरान झूठी प्रकोप चेतावनी',
      listenScript:
        'अधिकारी कंसोल क्षेत्रीय झींगा फार्म क्लस्टर, कई फार्मों के संकेत और ST-DBSCAN मूल्यांकन के नतीजे दिखाता है।',
      region: 'पश्चिम गोदावरी, आंध्र प्रदेश',
      farmerApp: 'किसान ऐप',
      kpiClusters: 'सक्रिय क्लस्टर',
      kpiFlaggedFarms: 'असामान्य संकेत वाले फार्म',
      kpiReporting: 'रिपोर्ट करने वाले फार्म',
      kpiDetection: 'पहचान दर',
      farmsUnit: 'फार्म',
      pondsUnit: 'तालाब',
      mapTitle: 'प्रकोप मानचित्र',
      legendHealthy: 'सामान्य',
      legendWatch: 'निगरानी',
      legendHigh: 'प्रकोप क्लस्टर में',
      legendSilent: 'हाल में रिपोर्ट नहीं',
      alertsTitle: 'प्रकोप चेतावनियाँ',
      noClusters: 'इस दिन कोई क्लस्टर नहीं मिला। टाइमलाइन को D10–D14 पर ले जाएँ।',
      severityHigh: 'उच्च',
      severityWatch: 'निगरानी',
      confidenceHigh: 'उच्च भरोसा',
      confidenceMedium: 'मध्यम भरोसा',
      confidenceGap: 'घटा हुआ भरोसा — रिपोर्टिंग अंतराल',
      signalMortality: 'मृत्यु बढ़ रही है',
      signalFeeding: 'चारे में गिरावट',
      signalPh: 'pH में बदलाव',
      signalTemperature: 'तापमान असामान्य',
      showOnMap: 'मानचित्र पर दिखाएँ',
      methodTitle: 'पहचान कैसे काम करती है',
      methodBody:
        'ST-DBSCAN दूरी (किमी) और समय (घंटे) में पास की असामान्य फार्म रिपोर्ट को समूह में जोड़ता है। क्लस्टर के लिए कम से कम 3 अलग फार्म और मृत्यु का संकेत चाहिए। गायब रिपोर्ट को कभी सबूत नहीं माना जाता।',
      paramsLabel: 'पैरामीटर',
      confusionTitle: 'कन्फ़्यूज़न मैट्रिक्स',
      allTargetsMet: 'सभी लक्ष्य पूरे: ≥ 85% पहचान, ≤ 10% झूठी चेतावनी',
      targetsMissed: 'एक या अधिक लक्ष्य पूरे नहीं हुए',
      datasetNote: 'मूल्यांकन डेटा: 40 फार्म, 14 दिन, प्रकोप और सामान्य नियंत्रण परिदृश्य',
      runGapTest: 'गैप मूल्यांकन चलाएँ',
      runningGapTest: 'गायब और देर से आई रिपोर्ट के साथ जाँच हो रही है…',
      gapResultTitle: 'गायब और देर से आई रिपोर्ट के साथ नतीजा',
      gapObserved: 'मिली रिपोर्टिंग',
      gapExpected: 'अपेक्षित रिपोर्टिंग',
      gapLate: 'बफ़र की गई देर से आई रिपोर्ट',
      gapScenario: 'आख़िरी 48 घंटे 30% फार्म चुप और सभी रिपोर्ट 12 घंटे देर से',
      colFarm: 'फार्म',
      colStatus: 'स्थिति',
      colSignals: 'संकेत',
      colLastReport: 'अंतिम रिपोर्ट',
      statusReporting: 'रिपोर्ट कर रहा है',
      statusSilent: 'चुप',
      statusFlagged: 'चिह्नित',
      noReportYet: 'रिपोर्ट नहीं',
      workflowTitle: 'जाँच कार्यप्रवाह',
      workflowHint: 'अपनी साइन-इन भूमिका के अनुसार मामले और सलाह प्रबंधित करें।',
      workflowRequiresFirebase: 'भूमिका-सुरक्षित जाँच कार्रवाइयों के लिए Firebase Auth और Functions कनेक्ट करें।',
      workflowEmail: 'अधिकारी ईमेल',
      workflowPassword: 'पासवर्ड',
      workflowSignIn: 'साइन इन',
      workflowSignOut: 'साइन आउट',
      workflowSignedIn: 'साइन इन भूमिका',
      workflowCluster: 'प्रकोप क्लस्टर',
      workflowAssignee: 'नियुक्त अधिकारी',
      workflowVisitAt: 'दौरे की तारीख और समय',
      workflowAssignVisit: 'दौरा नियुक्त करें',
      workflowLabResult: 'लैब परिणाम',
      workflowRecordLab: 'लैब परिणाम दर्ज करें',
      workflowCloseReason: 'मामला बंद करने का नोट',
      workflowCloseCase: 'मामला बंद करें',
      workflowAdvisory: 'तेलुगु में सलाह',
      workflowSendAdvisory: '5 किमी के फार्मों को भेजें',
      workflowExport: 'मामले का इतिहास CSV निर्यात करें',
      workflowAudit: 'एडमिन ऑडिट लॉग लोड करें',
      workflowAuditAction: 'हाल की ऑडिट कार्रवाइयाँ',
      workflowSuccess: 'कार्रवाई पूरी हुई और ऑडिट दर्ज हुआ।',
      workflowRecipients: 'पंजीकृत फार्मों को भेजा गया',
    },
  },
};
