const link = (href: string, text: string) => (
  <a href={href} target="_blank" rel="noreferrer">
    {text}
  </a>
);

export const About = () => {
  return (
    <div class="about-tab">
      <div class="about-content">
        <h2>About This App</h2>
        <p>
          The oceans are the reservoirs of the world's heat. Much of the excess heat
          entering the earth since the dawn of the industrial age has gone into the oceans;
          they are now reaching the limits of their ability to absorb heat and CO₂ without
          triggering climate "tipping points." Increased ocean temperatures affect coral reefs,
          change how ocean currents flow, and provide more energy for hurricanes and typhoons.
          Monitoring ocean and air temperatures is an important part of climate science;
          this application lets everyone peer into that data
          and see what's happening across the globe and across time.
        </p>
        <p>
          It shows daily sea-surface and 2 m air temperatures from three
          sources, as actual temperatures or as anomalies: the difference from
          the long-term average for that place and time of year. The{' '}
          <strong>Globe</strong> tab maps one day at a time on a 3D globe; the{' '}
          <strong>Trends</strong> tab plots regional averages for every year
          on a single January–December axis, so this year can be compared with
          all the others. You should be able to see El Niño and La Niña phases
          forming and dissipating in the tropical Pacific, the tracks of
          hurricanes and typhoons, and marine heat waves, as well as the
          steady climb of the yearly curves.
        </p>

        <h3 style="margin-top: 1.8em">Choosing what to show</h3>
        <p>
          Click the current-view button in the header, or the{' '}
          <strong>Datasets</strong> button, to open the Datasets
          panel. Its grid shows every source (rows) against what it offers:
          sea-surface temperature, and air temperature as a daily mean, maximum
          or minimum. Click any filled cell to switch; hover over an empty one
          to see why that source can't show it. The <strong>Anomaly</strong>{' '}
          checkbox switches between actual temperatures and anomalies, and the
          baseline menu next to it picks the reference period (see{' '}
          <a href="#baselines">Anomaly baselines</a> below). The choice applies
          to both the Globe and the Trends tab.
        </p>

        <h3 style="margin-top: 1.8em">Data sources</h3>
        <ul>
          <li>
            <strong>NOAA OISST</strong> (Optimum Interpolation Sea Surface
            Temperature, v2.1): daily 0.25° sea-surface temperature, blended
            from satellite, ship and buoy observations. It is about two days
            behind real time. Each day is published as preliminary first and
            replaced by a final version about two weeks later; the Trends tab
            draws preliminary days as a dotted line.{' '}
            {link(
              'https://www.ncei.noaa.gov/products/climate-data-records/sea-surface-temperature-optimum-interpolation',
              'About OISST',
            )}
            .
          </li>
          <li>
            <strong>ECMWF ERA5</strong>: the Copernicus global reanalysis,
            which combines observations with a weather model to reconstruct
            the atmosphere and ocean surface consistently since 1940. We use
            its daily (24-hour UTC) mean sea-surface and 2 m air temperature,
            regridded to OISST's 0.25° grid so the two are directly
            comparable. It is about six days behind real time, and its
            consistency over decades makes it the best choice for long-term
            trends.{' '}
            {link(
              'https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels',
              'About ERA5',
            )}
            .
          </li>
          <li>
            <strong>NOAA GFS</strong> (Global Forecast System): NOAA's
            operational weather model, used here for the most recent days. We
            take its 0.25° 2 m air temperature every three hours across each
            UTC day and reduce it to the daily mean, maximum and minimum. GFS
            is updated within hours, but the model is upgraded from time to
            time, so its record isn't consistent over many years; use ERA5 for
            long-term trends. GFS has no sea-surface temperature.{' '}
            {link('https://www.ncei.noaa.gov/products/weather-climate-models/global-forecast', 'About GFS')}
            .
          </li>
        </ul>
        <p>
          The globe has maps from January 2024 on. The Trends graphs reach
          further back: OISST and ERA5 from 1982, GFS from March 2021. An open-source
          pipeline downloads each source every night, computes the anomalies
          and regional averages, and publishes the results; this site reads
          them directly.
        </p>

        <h3 style="margin-top: 1.8em">The Globe tab</h3>
        <ul>
          <li>Drag to rotate, and scroll, pinch or use the touchpad to zoom</li>
          <li>Horizontal scrolling rotates the globe left and right</li>
          <li>
            Pick a date with the slider at the bottom, or press play to animate
            through time. The <strong>Options</strong> panel has the playback
            speed, a loop start date, and auto-rotation.
          </li>
          <li>
            Click any point on the globe to read its coordinates, place name,
            and every source's value there for the current date, to 0.01 °C
            for the 0.25° grid cell. Place names come from bundled Natural
            Earth outlines, refined for land points by{' '}
            <a href="https://www.bigdatacloud.com/" target="_blank" rel="noopener noreferrer">
              BigDataCloud
            </a>
            's free reverse geocoder, which receives the clicked coordinates.
          </li>
          <li>
            <strong>Copy share link</strong> (in Options) copies a link that
            reproduces the exact view, date and animation.
          </li>
          <li>
            <strong>Save movie</strong> (in Options) saves the animation as an
            MP4 file, in browsers that support WebCodecs (Chrome, Edge, Safari
            16.4+).
          </li>
          <li>
            <strong>Keyboard shortcuts:</strong>
            <ul style="margin-top: 0.5em;">
              <li><strong>Spacebar</strong>: play/pause the animation</li>
              <li><strong>Left/Right arrows</strong>: go back or forward one day</li>
              <li><strong>A</strong>: toggle actual/anomaly (hold to peek, release to snap back)</li>
              <li><strong>V</strong>: switch variable (sea / air temperature)</li>
              <li>
                <strong>S</strong>: switch to the next source for this variable
                (OISST/ERA5 for sea, ERA5/GFS for air)
              </li>
              <li><strong>R</strong>: toggle auto-rotation</li>
              <li><strong>L</strong>: loop playback from the current date (press again to clear)</li>
              <li><strong>Esc</strong>: close the point readout</li>
              <li><strong>?</strong>: open this About tab</li>
            </ul>
          </li>
        </ul>
        <p>
          The color scales run from cold (blues and purples) to warm (yellow,
          orange, red and beyond), with a range suited to each dataset. On the
          sea-surface anomaly maps, the warm side reaches +7 °C but the cold
          side only −3 °C: warming has made the warmest anomalies more than
          twice as large as the coldest.
        </p>

        <h3 style="margin-top: 1.8em">The Trends tab</h3>
        <p>
          <strong>Single</strong> view shows one region with a line for each
          year, the latest year on top. Hover to read the nearest year's
          value; click a line to highlight that year (click again to clear).
          The chart marks the all-time record and the latest reading. Scroll
          inside the chart, or drag the slider beneath it, to zoom in on part
          of the year; shift-scroll pans, and on a touchscreen you can pinch.{' '}
          <strong>Grid</strong> view shows small charts for every region at
          once; click one to open it in Single view.
        </p>

        <h3 style="margin-top: 1.8em">Regions</h3>
        <p>
          The Trends tab covers ten regions: a near-global average (60°S–60°N),
          the tropics (±23.5°), each hemisphere (equator to 60°), the Niño 3.4 box used in ENSO
          indices, and the five major ocean basins. Sea-surface averages
          include only ocean; air-temperature averages include land too, apart
          from the ocean basins. Air temperature also has a whole-globe average
          (pole to pole, from 2014 on), comparable to the global figures
          Copernicus publishes. Sea-surface temperature has none, since the
          polar oceans are mostly sea ice.
        </p>
        <img
          src="/regions-map.png"
          alt="World map showing the ten regions used in the Trends tab — five ocean basins as colored areas plus bbox overlays for global, tropics, hemispheres, and Niño 3.4."
          class="about-figure"
        />
        <p>
          Basin boundaries broadly follow the IHO <em>Limits of Oceans and
          Seas</em>, including each ocean's open marginal seas (Bering, Sea of
          Japan, Coral Sea for the Pacific; Caribbean, Gulf of Mexico,
          Norwegian Sea for the Atlantic; Barents, Kara, Laptev, Beaufort for
          the Arctic; etc.). Semi-enclosed or climatically distinct bodies —
          Mediterranean, Baltic, Black Sea, Hudson Bay, Red Sea, Persian Gulf —
          are deliberately excluded so the basin means reflect open-ocean
          dynamics rather than the very different conditions of enclosed seas.
          Each regional average is area-weighted (cells near the equator count
          more than cells near the poles, in proportion to the area each grid
          cell actually covers on Earth).
        </p>

        <h3 id="baselines" style="margin-top: 1.8em">Anomaly baselines</h3>
        <p>
          The baseline menu in the Datasets panel picks the period anomalies
          are measured against, for the globe and the graphs alike:
        </p>
        <ul>
          <li>
            <strong>1971–2000</strong>: NOAA's own climatology for OISST, and an
            ERA5 climatology for ERA5 and GFS. GFS anomalies use ERA5's because
            GFS has no long, consistent record of its own; this also keeps the
            two directly comparable.
          </li>
          <li>
            <strong>1991–2020</strong>: the current WMO climate normal. For
            the graphs, each region's 1991–2020 daily climatology is built from
            that region's own daily averages the way Copernicus builds its
            ERA5 one, so the whole-globe ERA5 anomalies match Copernicus's
            Climate Pulse to about 0.001 °C. OISST uses NOAA's own 1991–2020
            climatology.
          </li>
          <li>
            <strong>Pre-industrial (1850–1900)</strong>: the IPCC reference
            for warming targets such as 1.5 °C. No satellite or reanalysis
            record reaches that far back, so each source's 1991–2020 anomaly is
            shifted by the 1991–2020 vs. 1850–1900 difference from long-record
            reconstructions: the average of{' '}
            {link('https://berkeleyearth.org/data/', 'Berkeley Earth')},{' '}
            {link('https://www.metoffice.gov.uk/hadobs/hadcrut5/', 'HadCRUT5')}{' '}
            and{' '}
            {link('https://www.ncei.noaa.gov/products/land-based-station/noaa-global-temp', 'NOAAGlobalTemp')}{' '}
            for air temperature (the three Copernicus uses), and of{' '}
            {link('https://www.ncei.noaa.gov/products/extended-reconstructed-sst', 'ERSSTv6')}{' '}
            and{' '}
            {link('https://psl.noaa.gov/data/gridded/data.cobe2.html', 'COBE-SST2')}{' '}
            for sea-surface temperature. Where a reconstruction has no
            early observations (mostly near the poles), it is held to its own
            producers' published global average rather than to another
            dataset's estimate.
          </li>
        </ul>
        <p>
          Each baseline shifts a region's curve by an amount that varies
          through the year but is the same every year, so it changes the zero
          line, not the shape. The globe uses a smoothed version of the same
          shift for each map cell, so a region's average read off the globe
          can differ from its graph by a few hundredths of a degree, and
          by up to about a degree for air temperature over the polar oceans
          at the sharp turns of their seasons; the graphs are exact. The
          pre-industrial shift is an estimate: observations before 1900 were
          sparse, especially in the Southern Hemisphere and polar oceans, so
          it's smoothed to scales of roughly 500 km, and the reconstructions
          disagree by 0.1–0.2 °C globally depending on the month (early ship
          measurements are a known source of bias), and by over 1 °C over the
          Southern Ocean, where almost nothing was measured. Over
          the ocean, the air-temperature shift comes from blended records that
          use sea-surface temperature there, which the IPCC puts within 10% of
          true air-temperature warming. To compare with whole-planet figures
          such as Copernicus's, use the whole-globe region rather than the
          60°S–60°N one. The full method, datasets, math, and validation are
          documented{' '}
          {link('https://github.com/garyo/sea-surface-temp-viz/blob/main/doc/baselines.md', 'here')}
          .
        </p>

        <p>
          This is an open-source project under the MIT license.<br />
          Data pipeline:{' '}
          {link('https://github.com/garyo/sea-surface-temp-viz', 'View source code on GitHub')}
          <br />
          This viewer:{' '}
          {link('https://github.com/garyo/globe-viz', 'View source code on GitHub')}
        </p>
        <p style="font-size: 0.9rem; margin-top: 20px;">
          Created by {link('https://oberbrunner.com', 'Gary Oberbrunner')}, © 2025–2026
        </p>
      </div>
    </div>
  );
};
