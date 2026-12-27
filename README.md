# SmartBite

**Beat the Queue. Own Your Break.**

SmartBite is an interactive prototype for college canteen crowd intelligence and waiting-time prediction. It helps students check the crowd, compare counters, predict busy times and plan a visit, and it lets administrators simulate canteen activity.

All figures are simulated estimates based on sample data and simple rules. The prototype does not use real sensors or cameras.

## Features

- Dashboard with crowd gauge, average wait, peak hour, trend chart and best time to visit
- Counter-wise queues and fastest counter recommendation (Main meals, Snacks, Juice, Fast food)
- Crowd Prediction Studio and Smart Visit Planner for any day and time
- Alerts for rising crowds, long queues, quiet periods, closed counters and events
- Analytics with hourly, weekly and historical charts and a peak-hour heatmap
- Admin control room: adjust the crowd, trigger a surge, advance the simulated time, open or close counters and change service speed
- Event Impact Simulator for college events
- Student and Admin views, light and dark themes, and state saved in local storage

## Tech stack

React (Vite), Recharts, lucide-react, React Context with useReducer, plain CSS.

## Run it

1. Install Node.js (LTS version).
2. In the project folder, run:

```
npm install
npm run dev
```

3. Open the link it prints, usually http://localhost:5173.

## Project structure

```
src/
  data/sampleData.js     sample counters, events and starting state
  engine/engine.js       prediction, queue, wait and alert rules
  store/SimContext.jsx   shared state and local storage
  components/            layout and shared UI pieces
  views/                 Dashboard, Counters, Predict, Alerts, Analytics, Admin
```
