import React from 'react';
import { ClipboardCopy } from 'lucide-react';

export const CodeViewer: React.FC = () => {
  const cCode = `#include <stdio.h>
#include <stdbool.h>
#include <unistd.h> // for sleep()

// MOCK GPIO PIN DEFINITIONS
// In a real microcontroller (e.g., Arduino/STM32), these would map to physical pins.
#define SENSOR_ENTRY_PIN 1
#define SENSOR_EXIT_PIN  2
#define MAX_SEATS 40

int passengers = 0;

// Mock function to simulate reading a digital IR sensor
// Returns 1 if beam broken (person detected), 0 otherwise
int digitalRead(int pin) {
    // NOTE: In actual hardware, this reads the voltage state of the pin.
    // For this logic demo, we assume it returns triggered states from hardware.
    return 0; 
}

void updateDisplay() {
    printf("\\n[SYSTEM] Occupancy: %d / %d | Vacant: %d\\n", 
           passengers, MAX_SEATS, MAX_SEATS - passengers);
    
    if (passengers >= MAX_SEATS) {
        printf("[ALERT] BUS FULL! Do not stop for new passengers.\\n");
    }
}

void loop() {
    // 1. Poll Entry Sensor
    if (digitalRead(SENSOR_ENTRY_PIN) == 1) {
        if (passengers < MAX_SEATS) {
            passengers++;
            printf(">> SENSOR TRIGGERED: Passenger Entered\\n");
            updateDisplay();
            // Debounce: wait for sensor to clear so we don't count 1 person twice
            sleep(1); 
        } else {
            printf("!! ENTRY DENIED: Bus is Full !!\\n");
        }
    }

    // 2. Poll Exit Sensor
    if (digitalRead(SENSOR_EXIT_PIN) == 1) {
        if (passengers > 0) {
            passengers--;
            printf("<< SENSOR TRIGGERED: Passenger Exited\\n");
            updateDisplay();
            sleep(1); // Debounce
        }
    }
    
    // Small delay to prevent CPU hogging in loop
    usleep(100000); // 100ms
}

int main() {
    printf("--- SMART BUS SENSOR SYSTEM INITIALIZED ---\\n");
    printf("Waiting for IR Sensor signals...\\n");
    
    while(1) {
        loop();
    }
    return 0;
}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(cCode);
    alert("Code copied to clipboard!");
  };

  return (
    <div className="bg-gray-900 text-gray-300 rounded-xl shadow-lg overflow-hidden flex flex-col h-full max-h-[600px]">
      <div className="bg-gray-800 p-4 flex justify-between items-center border-b border-gray-700">
        <div className="flex flex-col">
           <h3 className="text-white font-mono font-semibold">firmware.c</h3>
           <span className="text-xs text-gray-400">Embedded Sensor Logic</span>
        </div>
        <button 
          onClick={copyToClipboard}
          className="flex items-center gap-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-xs text-white transition-colors"
        >
          <ClipboardCopy size={14} />
          Copy
        </button>
      </div>
      <div className="p-4 overflow-auto font-mono text-xs md:text-sm leading-relaxed">
        <pre>
          <code>{cCode}</code>
        </pre>
      </div>
    </div>
  );
};