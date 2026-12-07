
package com.nodepulse.agent;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

public class MetricsSender {

    private static final String SERVER_URL =
            "http://localhost:8080/api/metrics";

    private static final int MAX_RETRIES = 3;

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    public void sendMetrics(SystemMetrics metrics) {

        String json = String.format(
                "{\"hostname\":\"%s\",\"cpuUsage\":%.2f,\"ramUsage\":%.2f,\"diskUsage\":%.2f}",
                metrics.getHostname(),
                metrics.getCpuUsage(),
                metrics.getRamUsage(),
                metrics.getDiskUsage()
        );

        for (int attempt = 1; attempt <= MAX_RETRIES; attempt++) {

            try {
                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(SERVER_URL))
                        .timeout(Duration.ofSeconds(5))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(json))
                        .build();

                HttpResponse<String> response = client.send(
                        request,
                        HttpResponse.BodyHandlers.ofString()
                );

                int statusCode = response.statusCode();

                if (statusCode >= 200 && statusCode < 300) {
                    System.out.println(
                            "Server Response: " + response.body()
                    );
                    return;
                }

                System.out.println(
                        "Server returned HTTP " + statusCode
                );

            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                System.out.println("Metric sending interrupted.");
                return;

            } catch (Exception e) {
                System.out.println(
                        "Attempt " + attempt +
                        " failed: " + e.getMessage()
                );
            }

            if (attempt < MAX_RETRIES) {
                try {
                    System.out.println("Retrying in 1 second...");
                    Thread.sleep(1000);

                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    System.out.println("Retry interrupted.");
                    return;
                }
            }
        }

        System.out.println(
                "ERROR: Unable to send metrics after "
                + MAX_RETRIES + " attempts."
        );
    }
}
