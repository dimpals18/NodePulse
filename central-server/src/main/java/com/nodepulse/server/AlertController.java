
package com.nodepulse.server;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "http://localhost:5500")
@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final AlertRepository alertRepository;

    public AlertController(AlertRepository alertRepository) {
        this.alertRepository = alertRepository;
    }

    // Get all active alerts
    @GetMapping("/active")
    public List<Alert> getActiveAlerts() {
        return alertRepository.findByStatus("ACTIVE");
    }

    // Get complete alert history
    @GetMapping("/history")
    public List<Alert> getAlertHistory() {
        return alertRepository.findAll();
    }
}
