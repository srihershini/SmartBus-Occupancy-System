SmartBus Occupancy Tracker (Intelligent Mobility OS) is a real-time public transit monitoring, passenger assistance, and fleet visibility web application designed to solve a common urban mobility problem: passengers and transit staff have no clear, real-time way to know how many seats are occupied or vacant on a bus, when it will arrive, or whether a passenger needs boarding or accessibility assistance.
Built with React 19, TypeScript, Tailwind CSS, Leaflet.js (OpenStreetMap + Heatmap), and Google Gemini AI (@google/genai), the app unifies four connected views-Dispatch, Passenger, Station Display, and Hardware Firmware-into a single synchronized system.

1. Complete Breakdown of Application Features
A. Dispatch Dashboard (Dispatch View-Conductor & Driver Operations)
Designed for the bus driver, conductor, and transit control center, this view tracks live seat capacity (configured for 40 seats in a 10-row × 4-column layout) and manages incoming passenger requests.
Conductor Alert Center (Priority Requests)
Receives real-time requests sent from the Passenger App for:
Wheelchair Ramp Requests (highlighted with a pulsing blue border)
Assistance Requests (amber badge)
Boarding Requests (emerald badge)
Displays the request type, the bus stop name where it was triggered, and a badge showing the count of pending (NEW) requests.
Triggers device vibration (navigator.vibrate) on alert arrival and lets the conductor acknowledge/clear each request with one click.
AI Optical Vision Sensor (CameraSensor)
Uses the device camera (navigator.mediaDevices.getUserMedia) with front/rear lens switching (user / environment) and a manual activation gate (avoiding unwanted camera prompts on initial load).
Captures a rolling buffer of 15 JPEG frames at 4 FPS (every 250 ms) and runs automated AI analysis every 3 seconds (plus a manual Force Sensing Scan button).
Sends the frame sequence to Gemini 3 Flash (gemini-3-flash-preview) to detect directional movement across the doorway threshold:
Right-to-Left motion → classified as ENTRY (INBOUND), incrementing occupancy.
Left-to-Right motion → classified as EXIT (OUTBOUND), decrementing occupancy.
Outputs structured JSON (peopleCount, action, confidence, vector) capable of counting multiple or partially visible passengers at once.
Includes built-in rate limiting and quota protection: a 1-second minimum gap queue between requests and an automatic 60-second cooldown/recalibration state if rate limits (429 / RESOURCE_EXHAUSTED) occur.
Live Seating Map (BusVisualizer)
Renders an interactive top-down 40-seat bus cabin diagram (driver CAB at the front, 2+2 seating separated by a center aisle).
Seats dynamically transition between Vacant (slate) and Occupied (glowing blue with pulse animation).
System Controls & Live Telemetry (Controls)
Live Counters: Displays Available seats, Onboard passengers (turns red above 80% capacity), and Manual Entries.
Optical Sensor Toggle: Turns the AI camera sensor on or off.
Manual Override Buttons: + Entry and - Exit buttons (clamped between 0 and 40 seats) for manual conductor counting alongside or instead of the camera.
Simulate Sensor Burst: Triggers an automated sequence (ENTRY, ENTRY, EXIT with 0.95 confidence) to test and demonstrate live tracking without needing physical passengers in front of a camera.
Reset Tracker: Clears occupancy, logs, manual count, and priority alerts back to zero.
AI Optimization Insights Service (AIReport & geminiService)
Includes an AI flow-analysis utility (analyzePassengerFlow using gemini-3-flash-preview) that inspects recent passenger entry/exit logs and current occupancy to generate concise, 5-word operational advice for the driver (available in the codebase as components/AIReport.tsx).
B. Passenger App (Passenger View — Commuter & Accessibility Companion)
Designed for commuters waiting at a stop or riding onboard, providing real-time bus tracking, seat visibility, and extensive inclusivity features.
Digital LED Header Display
Styled with a dot-matrix LED font (DotGothic16) mimicking real transit signage, displaying:
Destination (TIDEL PARK / டைடல் பார்க்)
Live Speed (km/h)
Vacant Seats (turns red when >90% full)
Estimated Time of Arrival (ETA) in minutes (turns red during heavy traffic).
Live Interactive GPS Map & Traffic Heatmap
Powered by Leaflet and OpenStreetMap (styled for high-visibility dark mode) tracking a simulated 10.2 km urban corridor (Avinashi Road Express in Coimbatore):
Stops along the route:
Gandhipuram Central (0.0 km)
Lakshmi Mills (2.1 km)
Peelamedu (4.8 km)
Hope College (7.2 km)
Tidel Park / IT SEZ (10.2 km)
Features an animated live bus marker, glowing route polyline, clickable stop markers, a Follow Bus camera lock toggle, and a Traffic View Heatmap (leaflet.heat) highlighting congestion zones that dynamically slow simulated bus speed and adjust ETA.
Stop Search & Route Landmarks Timeline
Search bar supporting both English and Tamil stop names, smoothly flying the map camera to the selected stop.
Interactive vertical route timeline showing every stop, accessibility status indicators (wheelchair-accessible stops marked), and destination selection with active alert bell icons.
Smart Proximity & Destination Arrival Alerts
Proximity Alert (~2 minutes away): Displays a top banner, vibrates, and announces "You are almost at [Stop]. Please prepare to deboard."
General Stop Arrival Alert: Announces each stop as the bus arrives, including current onboard count and remaining vacant seats.
Target Destination Reached Alert: Displays a prominent green arrival banner, triggers a high-intensity vibration sequence, and announces "Attention! You have reached your destination: [Stop]. Please deboard carefully."
Comprehensive Accessibility & Inclusivity Suite
Bilingual Interface (English & Tamil / தமிழ்): Instantly translates all UI labels, stop names, LED board text, and spoken announcements.
High Contrast Mode: Switches the entire interface to stark black/white/yellow high-visibility styling with thick borders and enlarged icons (32px) for low-vision users.
Voice Guidance (speakStatus): Uses browser Web Speech API (SpeechSynthesisUtterance)—with optional Gemini 2.5 Flash TTS (gemini-2.5-flash-preview-tts, Kore voice)—to speak stop arrivals, seat availability, proximity warnings, language changes, and request confirmations.
Visual Flashing Screen Alerts: Flashes a thick animated blue screen border (visual-alert-active) for hearing-impaired passengers whenever a stop is reached or a request is confirmed.
Customizable Haptic / Vibration Settings: Lets users customize Vibration Intensity (Low, Medium, High) and choose distinct Vibration Patterns (Classic, Pulse, Strong, Extended, Double Tap) separately for arrival alerts and request confirmations.
One-Tap Priority Assistance Requests:
Boarding (alerts conductor someone is waiting to board)
Help / Assistance (general rider support)
Request Wheelchair Ramp (alerts conductor to deploy the ramp on the low-floor bus)
Assistance for Deboarding (alerts conductor to assist when exiting)
C. Station External Display (Station View — Bus Stop Digital Signage)
Designed for LED/LCD information boards mounted at bus stations (e.g., Station: Central Terminal).
Vacancy Status Pill: Shows a pulsing status dot (green/yellow/red) and clear text: SEATS AVAILABLE or NO VACANCY (when occupancy exceeds 95%).
Large Numeric Counters: High-contrast Onboard and Vacant seat counts readable from a distance.
Synchronized Arrival Countdown: Displays a large Next Arrival (Minutes) countdown synced with the bus's live route progress.
D. Hardware Reference Firmware (API View — Embedded C Code)
Bridges the software simulation with real-world physical deployment (firmware.c in CodeViewer):
Provides copy-ready C firmware for microcontrollers (such as Arduino or STM32).
Polls two digital IR beam-break sensors (SENSOR_ENTRY_PIN and SENSOR_EXIT_PIN) in a 100ms loop.
Counts passengers in/out with a 1-second debounce delay to prevent double-counting a single person.
Enforces MAX_SEATS = 40, logs occupancy/vacancy status, and triggers a [ALERT] BUS FULL! Do not stop for new passengers warning when capacity is reached.

2. How This App Helps Society

3. Eliminates Commuter Uncertainty & Waiting Anxiety
Passengers waiting at a stop—or viewing the Station Display—know before the bus arrives how many seats are actually free and how many minutes away it is.
Workers, students, and daily commuters can make informed decisions (e.g., catching the current bus vs. waiting for the next one instead of squeezing onto an overcrowded vehicle).

4. Promotes Inclusive & Dignified Mobility for Persons with Disabilities & the Elderly
Visually impaired riders get spoken stop-by-stop seat counts, proximity alerts, high-contrast UI, enlarged icons, and distinct tactile vibration patterns.
Hearing-impaired riders receive clear visual screen-border flashes and customizable haptic vibration alerts so they never miss their stop.
Wheelchair users & elderly passengers can discreetly notify the conductor with one tap to deploy a ramp or assist with boarding/deboarding—removing the stress of shouting or waving in crowded traffic.
Regional language inclusivity (English & Tamil) ensures local commuters who are not fluent in English can navigate transit independently.

5. Improves Safety & Reduces Overcrowding
Real-time occupancy tracking alerts drivers and stations when a bus reaches capacity (NO VACANCY), discouraging dangerous overcrowding on footboards and aisles.
Accurate passenger counts help transit authorities enforce safe vehicle load limits.

6. Lowers Costs & Accelerates Smart-City Adoption
Offers a dual hardware path: cities can deploy low-cost infrared beam sensors using the included C microcontroller firmware, or use existing doorway cameras with AI vision—avoiding expensive proprietary turnstiles or ticketing gates.

7. Reduces Road Congestion & Carbon Emissions
By making public buses predictable, transparent, and accessible, more private vehicle users are encouraged to switch to public transit—reducing urban traffic congestion, fuel waste, and greenhouse gas emissions.
Traffic heatmap awareness and smoother boarding/alighting reduce bus dwell times at stops, keeping overall traffic flowing faster.

COINTRIBUTOR : Sri Hershini P
