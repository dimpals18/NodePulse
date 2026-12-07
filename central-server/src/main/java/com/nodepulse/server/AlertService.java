
package com.nodepulse.server;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class AlertService {

    private final AlertRepository alertRepository;

    public AlertService(AlertRepository alertRepository) {
        this.alertRepository = alertRepository;
    }

    public void evaluateMetrics(SystemMetrics metrics) {

        checkMetric(
            metrics.getHostname(),
            "CPU",
            metrics.getCpuUsage(),
            70,
            85
        );

        checkMetric(
            metrics.getHostname(),
            "RAM",
            metrics.getRamUsage(),
            70,
            85
        );

        checkMetric(
            metrics.getHostname(),
            "DISK",
            metrics.getDiskUsage(),
            80,
            90
        );
    }

    private void checkMetric(
        String hostname,
        String metricType,
        double actualValue,
        double warningThreshold,
        double criticalThreshold
    ) {

        Alert existingAlert =
            alertRepository.findFirstByHostnameAndMetricTypeAndStatus(
                hostname,
                metricType,
                "ACTIVE"
            );

        if (actualValue > warningThreshold) {

            String severity;
            double threshold;

            if (actualValue > criticalThreshold) {
                severity = "CRITICAL";
                threshold = criticalThreshold;
            } else {
                severity = "WARNING";
                threshold = warningThreshold;
            }

            if (existingAlert == null) {
                existingAlert = new Alert();
                existingAlert.setHostname(hostname);
                existingAlert.setMetricType(metricType);
            }

            existingAlert.setActualValue(actualValue);
            existingAlert.setThreshold(threshold);
            existingAlert.setSeverity(severity);
            existingAlert.setStatus("ACTIVE");

            alertRepository.save(existingAlert);

        } else if (existingAlert != null) {

            existingAlert.setStatus("RESOLVED");

            // Record the exact time the alert was resolved
            existingAlert.setResolvedAt(LocalDateTime.now());

            alertRepository.save(existingAlert);
        }
    }
}
