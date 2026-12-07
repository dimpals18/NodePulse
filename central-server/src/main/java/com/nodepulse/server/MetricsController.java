
package com.nodepulse.server;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "http://localhost:5500")
@RestController
@RequestMapping("/api/metrics")
public class MetricsController {

    private final MetricsRepository metricsRepository;
    private final AlertService alertService;

    private SystemMetrics latestMetrics;

    public MetricsController(
        MetricsRepository metricsRepository,
        AlertService alertService
    ) {
        this.metricsRepository = metricsRepository;
        this.alertService = alertService;
    }

    @PostMapping
    public String receiveMetrics(@RequestBody SystemMetrics metrics) {

        latestMetrics = metrics;

        // Save metrics to MySQL
        metricsRepository.save(metrics);

        // Check metrics and generate alerts
        alertService.evaluateMetrics(metrics);

        System.out.println("Received System Metrics");
        System.out.println("Hostname: " + metrics.getHostname());
        System.out.println("CPU Usage: " + metrics.getCpuUsage());
        System.out.println("RAM Usage: " + metrics.getRamUsage());
        System.out.println("Disk Usage: " + metrics.getDiskUsage());

        return "Metrics received and saved successfully!";
    }

    @GetMapping
    public SystemMetrics getMetrics() {
        return latestMetrics;
    }

    @GetMapping("/history")
    public List<SystemMetrics> getMetricsHistory() {
        return metricsRepository.findAll();
    }
}
