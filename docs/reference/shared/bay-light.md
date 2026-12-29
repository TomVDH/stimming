# `bay-light.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Albedo's recipe for the toy and the Shader bench.
- `bayWeather()` maps the Weather driver to haze, cover, rain and sea state.
- `makeBayLight()` sets the sky bake and gives both renderers the same lights, fog colour and cloud shadow box.
- Cards: Weather, Daytime and Clouds.
