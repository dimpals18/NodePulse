
package com.nodepulse.agent;

import oshi.SystemInfo;
import oshi.hardware.CentralProcessor;

public class CpuMonitor implements Runnable {

    private volatile boolean running = true;

    @Override
    public void run() {

        SystemInfo systemInfo = new SystemInfo();
        CentralProcessor processor =
                systemInfo.getHardware().getProcessor();

        long[] previousTicks = processor.getSystemCpuLoadTicks();

        while (running) {
            try {
                Thread.sleep(1000);

                double cpuUsage =
                        processor.getSystemCpuLoadBetweenTicks(previousTicks) * 100;

                previousTicks = processor.getSystemCpuLoadTicks();

                System.out.printf("CPU Usage: %.2f%%%n", cpuUsage);

                if (cpuUsage > 85) {
                    System.out.println("WARNING: High CPU Usage!");
                }

            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                break;
            }
        }

        System.out.println("CPU monitoring stopped.");
    }

    public void stopMonitoring() {
        running = false;
    }
}
