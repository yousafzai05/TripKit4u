# TripKit

### Smart Travel Assistant

**TripKit** is a smart travel planning application developed by **SoftTech** to help travelers plan trips and pack efficiently. The app creates personalized packing plans based on trip details such as destination, travel dates, trip type, travel style, luggage type, and weather conditions.

> **Pack smarter. Travel easier.**

---

## About TripKit

TripKit is designed to make travel preparation simpler and more organized. Users can create and manage trips, receive personalized packing recommendations, track packing progress, and review travel insights.

The application provides a clean and modern interface with support for light, dark, and system-default themes.

---

## Features

* **Trip Planning**

  * Create and manage travel plans
  * Add destination and travel dates
  * Select trip type and travel style
  * Choose luggage preferences
  * Add optional trip notes

* **Smart Packing Plans**

  * Personalized packing recommendations
  * Categorized packing items
  * Custom packing items
  * Quantity tracking
  * Optional notes for individual items
  * Mark items as packed
  * Delete unwanted items
  * Edit existing packing items

* **Packing Progress**

  * Real-time packing completion percentage
  * Animated progress indicator
  * Packed and remaining item counts
  * Completion celebration when everything is packed

* **Trip Management**

  * View trip details
  * Edit existing trips
  * Delete trips with confirmation
  * Track trip duration and preferences

* **Travel Insights**

  * Average packing completion
  * Total trips planned
  * Top packing categories
  * Frequently used items
  * Completed trip statistics
  * Travel summary and smart tips

* **Appearance**

  * Light theme
  * Dark theme
  * System Default theme

* **User-Friendly Interface**

  * Clean and responsive design
  * Smooth animations
  * Interactive buttons and cards
  * Organized navigation
  * Mobile-friendly experience

---

## Tech Stack

| Technology                | Purpose                             |
| ------------------------- | ----------------------------------- |
| React Native              | Mobile application development      |
| Expo                      | Development and application tooling |
| JavaScript / TypeScript   | Application development             |
| React Hooks               | State and lifecycle management      |
| AsyncStorage              | Local data persistence              |
| Expo Haptics              | Haptic feedback                     |
| React Native Animated     | UI animations                       |
| React Native Vector Icons | Icons and interface elements        |

---

## Application Structure

```text
TripKit/
├── app/
├── assets/
│   └── images/
├── constants/
├── scripts/
├── .expo/
├── .vscode/
├── app.json
├── package.json
├── package-lock.json
├── eslint.config.js
├── tsconfig.json
└── README.md
```

---

## Core Functionality

### Create a Trip

Users can create a trip by providing:

* Trip name
* Destination
* Start date
* End date
* Trip type
* Travel style
* Luggage type
* Additional notes

TripKit then uses the trip information to organize the user's travel preparation.

### Manage Packing List

Users can:

1. View recommended packing items.
2. Add custom items.
3. Edit packing items.
4. Set item quantities.
5. Add item-specific notes.
6. Mark items as packed.
7. Delete items when they are no longer required.

### Track Progress

The Packing Plan screen provides a visual progress indicator showing how much of the packing list has been completed.

When all items are packed, TripKit displays a completion message:

> **You're all packed! Have a great trip.**

---

## Insights

TripKit includes an **Insights** section that helps users understand their travel and packing patterns.

It can display:

* Average packing completion
* Number of trips planned
* Most-used packing categories
* Frequently packed items
* Completed trips
* Total packed items
* Smart travel tips

---

## Theme Support

TripKit supports three appearance modes:

* **Light**
* **Dark**
* **System Default**

The System Default option automatically follows the device's current appearance preference.

---

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yousafzai05/TripKit4u.git
```

### 2. Navigate to the Project

```bash
cd TripKit4u
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Expo Development Server

```bash
npx expo start
```

You can then open the application using **Expo Go** on a mobile device or an available emulator.

---

## Development

This project was developed using the **Expo and React Native** ecosystem.

During development, the application focused on:

* Component-based UI development
* State management with React Hooks
* Local data handling
* Responsive mobile layouts
* Interactive user interfaces
* Animated UI elements
* Theme management
* Travel and packing data organization

---

## Developer

### Marjan Yousafzai

**Full Stack Developer**

Developed for **SoftTech**

* **GitHub:** [github.com/yousafzai05](https://github.com/yousafzai05)
* **LinkedIn:** [linkedin.com/in/marjan-yousafzai](https://www.linkedin.com/in/marjan-yousafzai/)
* **LinkedIn Post:** [linkedin.com/in/TripKit-Post](https://www.linkedin.com/posts/marjan-yousafzai_tripkit-reactnative-expo-activity-7492906655769051136-hutO?utm_source=share&utm_medium=member_desktop&rcm=ACoAAFvxKS8BSce2Mt9biloI89jiGK4qydxrvrA)

* **Email:** [yousafzaimarjan05@gmail.com](mailto:yousafzaimarjan05@gmail.com)

---

## Company

### SoftTech

**TripKit** is developed by **SoftTech**, with the goal of creating practical and user-friendly technology solutions.

---

## Project Status

**Version:** 1.0.0

**Status:** Completed

---

## License

This project is developed by **SoftTech** and **Marjan Yousafzai**.

© 2026 SoftTech. All rights reserved.
