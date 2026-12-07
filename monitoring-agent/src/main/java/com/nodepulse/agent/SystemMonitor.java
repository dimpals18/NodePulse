
package com.nodepulse.agent;

import oshi.SystemInfo;
import oshi.hardware.CentralProcessor;
import oshi.hardware.GlobalMemory;
import oshi.hardware.HardwareAbstractionLayer;
import oshi.software.os.OSFileStore;
import oshi.software.os.OperatingSystem;

public class SystemMonitor {

    public static void main(String[] args) throws InterruptedException {

        // Initialize hardware information
        SystemInfo systemInfo = new SystemInfo();
        HardwareAbstractionLayer hardware = systemInfo.getHardware();

        CentralProcessor processor = hardware.getProcessor();
        GlobalMemory memory = hardware.getMemory();
        OperatingSystem os = systemInfo.getOperatingSystem();

        // Prepare CPU measurement
        long[] previousTicks = processor.getSystemCpuLoadTicks();

        // Prepare sender
        MetricsSender sender = new MetricsSender();

        String hostname = System.getenv().getOrDefault(
                "COMPUTERNAME",
                System.getenv().getOrDefault("HOSTNAME", "unknown")
        );


        while (true) {

            Thread.sleep(1000);

            // 1. CPU calculation
            double cpuUsage =
                    processor.getSystemCpuLoadBetweenTicks(previousTicks) * 100;

            previousTicks = processor.getSystemCpuLoadTicks();

            // 2. RAM calculation
            long totalMemory = memory.getTotal();
            long availableMemory = memory.getAvailable();
            long usedMemory = totalMemory - availableMemory;

            double ramUsage =
                    (double) usedMemory / totalMemory * 100;

            // 3. Disk calculation
            double diskUsage = 0;
            boolean diskFound = false;
            boolean systemDiskSelected = false;

            String systemDrive = System.getenv("SystemDrive");

            for (OSFileStore disk : os.getFileSystem().getFileStores()) {

                long totalDisk = disk.getTotalSpace();
                long usableDisk = disk.getUsableSpace();

                if (totalDisk <= 0) {
                    continue;
                }

                long usedDisk = totalDisk - usableDisk;
                double currentDiskUsage =
                        (double) usedDisk / totalDisk * 100;

                System.out.println("Disk: " + disk.getMount());
                System.out.printf("Disk Usage: %.2f%%%n", currentDiskUsage);

                checkDisk(currentDiskUsage, disk.getMount());

                boolean isSystemDrive =
                        systemDrive != null &&
                        disk.getMount().toLowerCase().startsWith(
                                systemDrive.toLowerCase()
                        );

                if (!diskFound || (isSystemDrive && !systemDiskSelected)) {
                    diskUsage = currentDiskUsage;
                    diskFound = true;
                    systemDiskSelected = isSystemDrive;
                }
            }

            // 4. Display metrics
            System.out.println("\n===== NODEPULSE SYSTEM MONITOR =====");
            System.out.printf("Hostname: %s%n", hostname);
            System.out.printf("CPU Usage: %.2f%%%n", cpuUsage);
            System.out.printf("RAM Usage: %.2f%%%n", ramUsage);
            System.out.printf("Disk Usage: %.2f%%%n", diskUsage);

            // 5. Check alerts
            if (cpuUsage > 85) {
                System.out.println("WARNING: High CPU Usage!");
            }

            checkRam(ramUsage);

            // 6. Create metrics object
            SystemMetrics metrics = new SystemMetrics(
                    hostname,
                    cpuUsage,
                    ramUsage,
                    diskUsage
            );

            // 7. Send metrics to Central Server
            sender.sendMetrics(metrics);

            
        }

        //PSystem.out.println("NodePulse monitoring completed.");
    }

    public static void checkRam(double ramUsage) {
        if (ramUsage > 85) {
            System.out.println("WARNING: High RAM Usage!");
        }
    }

    public static void checkDisk(double diskUsage, String mount) {
        if (diskUsage > 90) {
            System.out.println("WARNING: High Disk Usage on " + mount);
        }
    }
}
