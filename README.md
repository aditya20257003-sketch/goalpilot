# goalpilot

Goal-first investing for young earners. Tell GoalPilot what you want to buy and when. It works out what to put aside each month, shows whether you are on track, and helps you respond when things change.

Live demo: https://aditya20257003-sketch.github.io/goalpilot/

Who it is for

Anyone saving for a goal 6 to 36 months away, such as a bike, laptop, trip or course.

What you can do
Set any goal: enter the price, time, savings, monthly deposit and income.
Check feasibility: see the future price, your projected money and any shortfall.
Close a gap: deposit more, buy later or choose a cheaper model.
Test moments that matter: market rally, market crash, price rise, rate cut or job loss.
Stay in control: no plan change happens until you approve it.
Ask in simple words: for example, laptop 80k in 1 year.
Learn the basics: understand debt and equity funds.
How to try it
Open the live demo. It starts with sample figures.
Tap Edit goal and enter your own numbers.
Tap Calculate my plan.
Tap Test a moment that matters and pick an event.
How allocation works

Plans use debt funds by default. Equity is optional and needs your consent.

Time left	Debt	Equity (if opted in)
More than 12 months	85%	15%
7 to 12 months	90%	10%
6 months or less	100%	0%

A shortfall is never solved by adding more equity.

How it calculates
Target: today’s price, increased by the yearly price rise.
Growth: deposits are made at month end, earn simple interest within the year and compound once a year.
Required deposit: rounded up to the next ₹100.
Equity: projections assume it earns the same as debt, with no extra return.
Loss estimate: based on a 30% market fall.
Taxes, fees and exit loads are ignored.
Limitations

This is a concept prototype. Calculations run in your browser. Gemini reads your message and words the reply, and fixed rules work out every amount. If Gemini is down, the assistant reads set phrases instead. It has no live market data, saved accounts or money movement, so refreshing the page resets it.

Projections are not guaranteed and this is not investment advice.

Run it locally

Download index.html and open it in any browser. Without the server it runs on set phrases.

Live AI set-up

The Gemini call is in api/goalpilot.js and runs on Vercel. Add your key there as GEMINI_API_KEY, then put your Vercel address in AI_HOST near the top of the script in index.html. Never put the key in index.html.

Built for PMx 2027.
