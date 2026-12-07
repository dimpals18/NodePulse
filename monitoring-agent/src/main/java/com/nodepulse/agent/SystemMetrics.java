package com.nodepulse.agent;

public class SystemMetrics {

    private String hostname;
    private double cpuUsage;
    private double ramUsage;
    private double diskUsage;

    public SystemMetrics(String hostname, double cpuUsage,
                         double ramUsage, double diskUsage) {
        this.hostname = hostname;
        this.cpuUsage = cpuUsage;
        this.ramUsage = ramUsage;
        this.diskUsage = diskUsage;
    }

    public String getHostname() {
        return hostname;
    }

    public double getCpuUsage() {
        return cpuUsage;
    }

    public double getRamUsage() {
        return ramUsage;
    }

    public double getDiskUsage() {
        return diskUsage;
    }
}
