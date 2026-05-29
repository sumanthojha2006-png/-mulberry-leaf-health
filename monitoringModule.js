// monitoringModule.js
// Modular software engine for AI-driven Silkworm Disease Detection and Mulberry Leaf Quality Assessment.

class MonitoringEngine {
  constructor() {
    this.state = {
      // General Status
      lastUpdated: new Date().toISOString(),
      preset: "healthy",
      
      // Silkworm Chamber Telemetry
      silkwormTelemetry: {
        co2: 650,                 // ppm (Optimal: < 1000 ppm)
        movementActivity: 85.0,   // % (Optimal: 75 - 90%)
        chewingSpeed: 80.0,       // % (Optimal: 70 - 90%)
        larvaeAnomaliesCount: 0,  // Counts of black spots, white larvae, etc.
      },

      // Mulberry Leaf Telemetry
      leafTelemetry: {
        moisture: 74.0,           // % (Optimal: 70 - 80%)
        freshnessIndex: 92.0,     // % (Optimal: 80 - 100%)
        colorGreenness: 90.0,     // % (Optimal: 80 - 100% vibrant green)
        instarSuitability: 4,     // Target feeding instar (1 - 5)
      },

      // Calculated Scores
      silkwormHealthScore: 96,    // 0 - 100 scale
      leafQualityScore: 94,       // 0 - 100 scale
      outbreakRisk: 5,            // % Outbreak Probability (0 - 100%)

      // Disease Probabilities (Calculated by AI Engine)
      diseases: {
        grasserie: 0,             // % probability
        flacherie: 0,             // % probability
        pebrine: 0,               // % probability
        heatCO2Stress: 0,         // % probability
      },

      alerts: [],
      recommendations: [],
      
      // Historical log (for trend charts)
      history: []
    };

    // Initialize with some dummy historical logs to represent previous hours
    this.initializeHistory();
    // Run initial analytics
    this.runAIAnalytics();
  }

  initializeHistory() {
    const now = Date.now();
    for (let i = 12; i >= 0; i--) {
      const timestamp = new Date(now - i * 3600 * 1000).toISOString();
      // Add slight noise to scores
      const noise1 = Math.sin(i) * 2;
      const noise2 = Math.cos(i) * 1.5;
      
      this.state.history.push({
        timestamp,
        silkwormHealthScore: Math.round(94 + noise1),
        leafQualityScore: Math.round(92 + noise2),
        outbreakRisk: Math.round(5 + Math.abs(noise1))
      });
    }
  }

  // Get current monitoring state
  getStatus() {
    return {
      ...this.state,
      lastUpdated: new Date().toISOString()
    };
  }

  // Set simulation preset
  triggerPreset(presetName) {
    this.state.preset = presetName;

    switch (presetName) {
      case "healthy":
        this.state.silkwormTelemetry = {
          co2: 680,
          movementActivity: 86.0,
          chewingSpeed: 85.0,
          larvaeAnomaliesCount: 0
        };
        this.state.leafTelemetry = {
          moisture: 75.0,
          freshnessIndex: 94.0,
          colorGreenness: 92.0,
          instarSuitability: 4
        };
        break;

      case "grasserie":
        // Grasserie thrives in hot, humid conditions.
        // Symptoms: milky skin, hyper-active crawl then lethargic, high anomaly count.
        this.state.silkwormTelemetry = {
          co2: 1200,
          movementActivity: 40.0, // Lethargic
          chewingSpeed: 15.0,     // Stopped feeding
          larvaeAnomaliesCount: 8  // Swollen, white larvae observed
        };
        this.state.leafTelemetry = {
          moisture: 72.0,
          freshnessIndex: 85.0,
          colorGreenness: 88.0,
          instarSuitability: 4
        };
        break;

      case "heat_stress":
        // Rearing room is poorly ventilated
        this.state.silkwormTelemetry = {
          co2: 2450,         // Dangerous (>2000 ppm)
          movementActivity: 20.0, // Sluggish/Inactive
          chewingSpeed: 35.0,
          larvaeAnomaliesCount: 2
        };
        this.state.leafTelemetry = {
          moisture: 60.0,
          freshnessIndex: 65.0,
          colorGreenness: 82.0,
          instarSuitability: 4
        };
        break;

      case "wilted_leaves":
        // Feed is dried, stale, or moldy. Leads to Flacherie.
        this.state.silkwormTelemetry = {
          co2: 850,
          movementActivity: 60.0,
          chewingSpeed: 25.0, // Rejecting feed
          larvaeAnomaliesCount: 3
        };
        this.state.leafTelemetry = {
          moisture: 42.0,       // Dried up (Optimal: 70-80%)
          freshnessIndex: 28.0, // Severe wilting
          colorGreenness: 65.0, // Yellowish/Brown edges
          instarSuitability: 4
        };
        break;

      case "nutrient_deficiency":
        // Leaf lacks protein/nitrogen. Silkworms feed but grow poorly.
        this.state.silkwormTelemetry = {
          co2: 700,
          movementActivity: 75.0,
          chewingSpeed: 60.0,
          larvaeAnomaliesCount: 0
        };
        this.state.leafTelemetry = {
          moisture: 72.0,
          freshnessIndex: 82.0,
          colorGreenness: 58.0, // Discolored/pale green leaves
          instarSuitability: 4
        };
        break;
        
      default:
        break;
    }

    this.runAIAnalytics();
    return this.getStatus();
  }

  // Update telemetry from external sensors/data streams
  updateTelemetry(telemetryData) {
    if (telemetryData.silkwormTelemetry) {
      this.state.silkwormTelemetry = {
        ...this.state.silkwormTelemetry,
        ...telemetryData.silkwormTelemetry
      };
    }
    if (telemetryData.leafTelemetry) {
      this.state.leafTelemetry = {
        ...this.state.leafTelemetry,
        ...telemetryData.leafTelemetry
      };
    }
    
    // Custom telemetry implies customized preset
    this.state.preset = "custom";
    
    this.runAIAnalytics();
    return this.getStatus();
  }

  // Execute a recommended corrective action
  executeAction(actionId) {
    const recIndex = this.state.recommendations.findIndex(r => r.id === actionId);
    if (recIndex === -1) return { success: false, error: "Action not found" };

    const recommendation = this.state.recommendations[recIndex];
    recommendation.applied = true;

    // Apply the real-world physical changes to variables
    switch (recommendation.trigger) {
      case "GRASSERIE_DETECTED":
        // Isolation and disinfection reduces anomaly count and stabilizes rearing
        this.state.silkwormTelemetry.larvaeAnomaliesCount = 0;
        this.state.silkwormTelemetry.movementActivity = 80.0;
        this.state.silkwormTelemetry.chewingSpeed = 75.0;
        break;

      case "HEAT_STRESS_DETECTED":
        // Fans and ventilation clean CO2
        this.state.silkwormTelemetry.co2 = 600;
        this.state.silkwormTelemetry.movementActivity = 82.0;
        break;

      case "WILTED_FEED_DETECTED":
        // Deploying fresh leaves restores leaf moisture, freshness, and chewing speed
        this.state.leafTelemetry.moisture = 75.0;
        this.state.leafTelemetry.freshnessIndex = 95.0;
        this.state.leafTelemetry.colorGreenness = 92.0;
        this.state.silkwormTelemetry.chewingSpeed = 85.0;
        break;

      case "LOW_NUTRITION_DETECTED":
        // Enrichment spray or selective feed replacement boosts color greenness
        this.state.leafTelemetry.colorGreenness = 88.0;
        break;

      default:
        break;
    }

    // Recalculate AI analytics after applying action
    this.runAIAnalytics();
    return { success: true, status: this.getStatus() };
  }

  // AI-driven Analytics Engines
  runAIAnalytics() {
    const sTel = this.state.silkwormTelemetry;
    const lTel = this.state.leafTelemetry;

    // 1. SILKWORM DISEASE DETECTION ENGINE
    let grasserieProb = 0;
    let flacherieProb = 0;
    let pebrineProb = 0;
    let heatCO2Stress = 0;

    // Grasserie logic: Swollen segments/milky larvae anomalies.
    if (sTel.larvaeAnomaliesCount > 0) {
      grasserieProb += sTel.larvaeAnomaliesCount * 10;
      if (this.state.preset === "grasserie") {
        grasserieProb += 20;
      }
    }
    grasserieProb = Math.min(100, Math.round(grasserieProb));

    // Flacherie logic: Sluggish chewing. Poor, stale, or wet leaf feed.
    if (lTel.freshnessIndex < 60 || lTel.moisture < 55) {
      flacherieProb += (60 - lTel.freshnessIndex) * 1.2 + (55 - lTel.moisture) * 1.5;
    }
    if (sTel.chewingSpeed < 50) {
      flacherieProb += (50 - sTel.chewingSpeed) * 0.8;
    }
    flacherieProb = Math.min(100, Math.round(flacherieProb));

    // Pebrine logic: Anomaly dark spot larvae. Pebrine has random mutations, slower growth.
    if (sTel.larvaeAnomaliesCount > 0 && this.state.preset !== "grasserie") {
      pebrineProb += sTel.larvaeAnomaliesCount * 15;
    }
    pebrineProb = Math.min(100, Math.round(pebrineProb));

    // CO2 Environmental Stress logic
    if (sTel.co2 > 1000) {
      heatCO2Stress += (sTel.co2 - 1000) * 0.05;
    }
    heatCO2Stress = Math.min(100, Math.round(heatCO2Stress));

    this.state.diseases = {
      grasserie: grasserieProb,
      flacherie: flacherieProb,
      pebrine: pebrineProb,
      heatCO2Stress: heatCO2Stress
    };

    // Calculate Silkworm Health Score
    // Health score drops based on diseases and extreme conditions
    let healthPenalty = (grasserieProb * 0.6) + (flacherieProb * 0.5) + (pebrineProb * 0.7) + (heatCO2Stress * 0.4);
    if (sTel.movementActivity < 60) {
      healthPenalty += (60 - sTel.movementActivity) * 0.5;
    }
    this.state.silkwormHealthScore = Math.max(10, Math.round(100 - healthPenalty));


    // 2. MULBERRY LEAF QUALITY ASSESSMENT ENGINE
    // Leaf quality score is calculated by a weighted index of moisture, freshness, and greenness.
    // Moisture (40%), Freshness (30%), Greenness (30%)
    let leafScore = (lTel.moisture * 0.4) + (lTel.freshnessIndex * 0.3) + (lTel.colorGreenness * 0.3);
    
    // Penalize if moisture is outside optimal sericulture feeding range (70% - 82%)
    if (lTel.moisture < 65) {
      leafScore -= (65 - lTel.moisture) * 1.5;
    } else if (lTel.moisture > 85) {
      leafScore -= (lTel.moisture - 85) * 1.0; // Excess wetness causes intestinal issues
    }

    this.state.leafQualityScore = Math.max(10, Math.min(100, Math.round(leafScore)));


    // 3. AI PREDICTIVE OUTBREAK ENGINE
    // Calculate probability of a severe rearing room outbreak in the next 48 hours.
    // Based on disease probabilities.
    let risk = 0;
    if (grasserieProb > 25 || flacherieProb > 25 || pebrineProb > 25) {
      risk = Math.max(grasserieProb, flacherieProb, pebrineProb) * 1.1;
    } else {
      risk = Math.max(5, Math.round(100 - this.state.silkwormHealthScore - 10));
    }
    this.state.outbreakRisk = Math.max(3, Math.min(99, Math.round(risk)));


    // 4. ALERTS AND AUTOMATED RECOMMENDATIONS GENERATOR
    this.generateAlertsAndRecommendations(grasserieProb, flacherieProb, pebrineProb, heatCO2Stress);

    // 5. UPDATE HISTORICAL STREAM
    // Save current values in local memory log (limited to last 20 points)
    const timestamp = new Date().toISOString();
    this.state.history.push({
      timestamp,
      silkwormHealthScore: this.state.silkwormHealthScore,
      leafQualityScore: this.state.leafQualityScore,
      outbreakRisk: this.state.outbreakRisk
    });
    if (this.state.history.length > 20) {
      this.state.history.shift();
    }
  }

  generateAlertsAndRecommendations(grasserie, flacherie, pebrine, heatCO2) {
    const sTel = this.state.silkwormTelemetry;
    const lTel = this.state.leafTelemetry;
    
    // Clear old unapplied recommendations and all alerts
    // Keep active recommendations if not applied, otherwise discard
    const oldRecs = this.state.recommendations.filter(r => r.applied);
    this.state.alerts = [];
    this.state.recommendations = [];

    // GRASSERIE ALERTS & ACTIONS
    if (grasserie > 30) {
      const severity = grasserie > 60 ? "critical" : "warning";
      this.state.alerts.push({
        id: "alert_grasserie",
        severity,
        type: "silkworm",
        message: `High risk of Grasserie Infection (${grasserie}% probability detected by AI models).`,
        timestamp: new Date().toISOString()
      });

      this.addRecommendation({
        id: "rec_isolate",
        action: "Isolate Affected Rearing Beds",
        description: "Move larvae showing white skin or swelling to a separate containment chamber. Disinfect the rearing bed with lime powder (Sanitech/Vijetha).",
        trigger: "GRASSERIE_DETECTED"
      });
    }

    // FLACHERIE ALERTS & ACTIONS
    if (flacherie > 30) {
      const severity = flacherie > 60 ? "critical" : "warning";
      this.state.alerts.push({
        id: "alert_flacherie",
        severity,
        type: "silkworm",
        message: `Potential Flacherie Outbreak (${flacherie}% probability). Chewing index is dangerously low.`,
        timestamp: new Date().toISOString()
      });

      this.addRecommendation({
        id: "rec_replace_feed",
        action: "Replace Mulberry Leaf Feed Immediately",
        description: "Discard wilted, stale, or overly moist feed. Provide fresh, clean mulberry leaves harvested in cool hours and stored at 20°C.",
        trigger: "WILTED_FEED_DETECTED"
      });
    }

    // PEBRINE ALERTS & ACTIONS
    if (pebrine > 30) {
      const severity = pebrine > 60 ? "critical" : "warning";
      this.state.alerts.push({
        id: "alert_pebrine",
        severity,
        type: "silkworm",
        message: `AI CV Model detected larvae anomalies indicating Pebrine Spores (${pebrine}% probability).`,
        timestamp: new Date().toISOString()
      });

      this.addRecommendation({
        id: "rec_disinfect_pebrine",
        action: "Quarantine Batch & Disinfect System",
        description: "Pebrine is transovarial. Destroy the affected batch. Wash rearing rooms with 2% formalin solution to eliminate persistent spores.",
        trigger: "GRASSERIE_DETECTED" // Reuses the anomaly reset trigger
      });
    }

    // ENVIRONMENTAL STRESS ALERTS
    if (heatCO2 > 30) {
      const severity = heatCO2 > 65 ? "critical" : "warning";
      this.state.alerts.push({
        id: "alert_heat_co2",
        severity,
        type: "env",
        message: `Environmental Stress: CO2 is ${sTel.co2} ppm (Optimal: <1000 ppm).`,
        timestamp: new Date().toISOString()
      });

      this.addRecommendation({
        id: "rec_environment",
        action: "Adjust Ventilation Settings",
        description: "Turn on rearing room exhaust fans to flush out CO2.",
        trigger: "HEAT_STRESS_DETECTED"
      });
    }

    // LEAF QUALITY ALERTS
    if (this.state.leafQualityScore < 75) {
      const severity = this.state.leafQualityScore < 50 ? "critical" : "warning";
      this.state.alerts.push({
        id: "alert_leaf_quality",
        severity,
        type: "leaf",
        message: `Poor Mulberry Leaf Quality: Quality score is ${this.state.leafQualityScore}/100. Parameters are out of optimal range.`,
        timestamp: new Date().toISOString()
      });

      if (lTel.moisture < 60 || lTel.freshnessIndex < 60) {
        this.addRecommendation({
          id: "rec_replace_feed_wilt",
          action: "Deploy Fresh High-Moisture Feed",
          description: "Current leaves are dehydrated or wilted. Harvest fresh leaves from irrigated fields and store in a humid leaf chamber.",
          trigger: "WILTED_FEED_DETECTED"
        });
      }

      if (lTel.colorGreenness < 70) {
        this.addRecommendation({
          id: "rec_greenness_enrich",
          action: "Apply Foliar Nutrient Enrichment",
          description: "Mulberry leaves exhibit chlorosis or nutrient deficits. Spray leaves with a mild foliar nutrient/urea enrichment solution.",
          trigger: "LOW_NUTRITION_DETECTED"
        });
      }
    }
  }

  addRecommendation(rec) {
    // Check if this recommendation was already applied in this session
    // (We track recommendation status so clicking "Apply" turns it off)
    rec.applied = false;
    this.state.recommendations.push(rec);
  }
}

module.exports = new MonitoringEngine();
