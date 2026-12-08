# Weather-aware truck routing

Pick a start, a destination, a departure time and a load weight. The app finds up to 3 routes, checks the forecast at points along each one for the hour the truck gets there, and recommends the safest route.

- App: https://weather-aware-truck-routing-ten-theta.vercel.app
- API: https://weather-truck-api-wiei.onrender.com/api/health

The API runs on Render's free plan, so the first request after a quiet period can take about a minute.

## How it works

1. Mapbox returns the routes and the drive time of every small piece of road.
2. Each route gets a checkpoint every 10, 25 or 50 miles, with the time the truck reaches it.
3. Open-Meteo gives the hourly forecast at each checkpoint, and we use the hour closest to the truck's arrival.
4. Wind, rain, snow and the load rules give each checkpoint a risk level, from Low to No Travel.
5. Routes are ranked by fewest No Travel miles, then fewest Severe miles, fewest High miles, lowest average risk and shortest drive.

The map shows the routes, checkpoints and risky stretches. The slider and play button move through the next 48 hours, showing the weather heatmap and the truck driving along the chosen route.

Built with Django and Django REST Framework on the backend, and React, TypeScript, MUI, TanStack Query and MapLibre on the frontend.

## Run it locally

You need Python 3.12, Node 22 and a Mapbox token.

```bash
cp .env.example backend/.env    # then add your MAPBOX_TOKEN

cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
python manage.py runserver      # http://localhost:8000

cd ../frontend
npm install
npm run dev                     # http://localhost:5173
```

Tests and checks:

```bash
cd backend && pytest && ruff check .
cd frontend && npm run build && npm run lint
```

The backend tests mock Mapbox and Open-Meteo, so they never call the real services.

## Assumptions

- The brief's ranges touch at the edges (rain is 0.10 to 0.25, then 0.25 to 0.50), so a value exactly on an edge goes to the higher band. For example, 0.25 in/hr of rain is High. No Travel starts at 55 mph of wind, and above 1.00 in/hr of rain or 3.0 in/hr of snow.
- "More than 30,000 lb" means strictly more. A load rule can raise the risk but never lower it.
- Wind means the steady wind speed. Gusts are shown in the app but don't change the level.
- Rain is Open-Meteo's rain plus showers.
- A checkpoint's level covers the road up to the next checkpoint, and the average risk is weighted by miles.
- No Travel miles are ranked first, before the brief's list. After that the order is strict, so a faster route with more High miles still loses.
- Drive times are Mapbox car times. They don't account for truck speeds, truck-only roads or rest breaks.
- Mapbox often gives fewer than 3 routes, so the extra ones come from routing through a point to the side of the direct line. A route only counts if it's at most 35% slower than the fastest and shares at most 80% of its road with the others. Some trips still end up with fewer than 3.
- Departure is on the hour, up to 15 days ahead (the forecast range), in your browser's time zone.
- Forecast points are rounded to a 0.25° grid (about 17 miles) and cached for an hour, so nearby checkpoints share one forecast.
- Hour 0 on the slider is the departure time.
- Open-Meteo's free plan limits how many places can be asked for per minute, and a very long trip at 10 mi can hit it. Wait a minute, or use 25 or 50 mi.
