// ============================================================
// 02_full_stack_export_v2.js
// Jacobian-Based Spatial Thermal Sensitivity Framework (JSTS)
// Full Feature Stack Export — Version 2
// Dhaka City Corporation, Bangladesh
// ============================================================
// Changes from v1:
//   - 15 predictor variables (was 9)
//   - Added: SAVI, IBI, NDBSI, Dist_Water, GS_Density
//   - Dropped: DEM (flat floodplain, minimal variation)
//   - Dropped: NDWI (kept MNDWI, stronger predictor)
//   - Landsat 9-only change detection: 2023 vs 2025
//   - POP null pixels filled with 0 via .unmask(0)
//
// Band order in full stack (15 bands + LST = 16 total):
//   1.  LST        — Land Surface Temperature (C)
//   2.  NDVI       — Normalized Difference Vegetation Index
//   3.  SAVI       — Soil Adjusted Vegetation Index
//   4.  NDBI       — Normalized Difference Built-up Index
//   5.  MNDWI      — Modified Normalized Difference Water Index
//   6.  BSI        — Bare Soil Index
//   7.  IBI        — Index-based Built-up Index (Xu 2008)
//   8.  NDBSI      — New Difference Bare Soil Index
//   9.  Albedo     — Broadband shortwave albedo (Liang 2001)
//   10. ISF        — Impervious Surface Fraction (GHS-BUILT-S)
//   11. Dist_Water — Distance to nearest water body (m)
//   12. GS_Density — Greenspace density (NDVI>0.3, 150m window)
//   13. BD         — Building Density (OSM footprints)
//   14. RD         — Road Density (OSM KDE)
//   15. POP        — Population Density (WorldPop 2020)
//
// Change detection bands (6 bands):
//   1. NDVI_2023, 2. NDVI_2025, 3. NDVI_change
//   4. LST_2023,  5. LST_2025,  6. LST_change
//
// CRS    : EPSG:32645 (UTM Zone 45N)
// Scale  : 30m
// Period : March-July 2025 (pre-monsoon composite)
//
// Author     : Ahad Kanak Prottay, Khulna University
// Supervisor : Professor Dr. Kazi Saiful Islam
// GEE Project: nice-particle-502420-h5
// ============================================================


// ============================================================
// 1. LOAD AOI
// ============================================================

var aoi = ee.FeatureCollection(
  'projects/nice-particle-502420-h5/assets/Ward'
);
var dcc = aoi.union().geometry();

Map.centerObject(dcc, 11);
Map.addLayer(
  ee.Image().paint(aoi, 0, 1),
  {palette: 'FF0000'},
  'DCC Ward Boundaries'
);
print('AOI loaded. Ward count:', aoi.size());


// ============================================================
// 2. SCALE FACTOR FUNCTION
// ============================================================
// USGS Landsat Collection 2 scaling
// Cristobal et al. (2018); Sajib & Wang (2020)

function applyScaleFactors(image) {
  var opticalBands = image.select('SR_B.')
    .multiply(0.0000275).add(-0.2);
  var thermalBand  = image.select('ST_B10')
    .multiply(0.00341802).add(149.0);
  return image
    .addBands(opticalBands, null, true)
    .addBands(thermalBand,  null, true);
}


// ============================================================
// 3. LANDSAT 9 — PRE-MONSOON COMPOSITE 2025
// ============================================================

var L9_col = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
  .filterBounds(dcc)
  .filterDate('2025-03-01', '2025-07-31')
  .filter(ee.Filter.lt('CLOUD_COVER', 20));

print('Landsat 9 scenes (2025):', L9_col.size());
print('Scene dates 2025:', L9_col.aggregate_array('DATE_ACQUIRED'));

var L9 = L9_col
  .map(applyScaleFactors)
  .median()
  .clip(dcc);


// ============================================================
// 4. LAND SURFACE TEMPERATURE (LST)
// ============================================================
// USGS Level-2 ST_B10 converted to Celsius
// Cristobal et al. (2018); Sekertekin & Bonafoni (2020)
// Landsat 9 validation: bias 0.08K, RMSE 1.04K (Meng et al. 2022)

var LST = L9.select('ST_B10')
  .subtract(273.15)
  .rename('LST')
  .toFloat();

Map.addLayer(
  LST,
  {min:25, max:45, palette:['blue','cyan','yellow','orange','red']},
  'LST 2025 (C)'
);

print('LST statistics:', LST.reduceRegion({
  reducer  : ee.Reducer.mean()
    .combine(ee.Reducer.min(),    '', true)
    .combine(ee.Reducer.max(),    '', true)
    .combine(ee.Reducer.stdDev(), '', true),
  geometry : dcc,
  scale    : 30,
  maxPixels: 1e9
}));


// ============================================================
// 5. SPECTRAL INDICES
// ============================================================

// --- 5.1 NDVI ---
// Sresto et al. (2022) — Dhaka: r = -0.86 to -0.91
var NDVI = L9.normalizedDifference(['SR_B5','SR_B4'])
  .rename('NDVI').toFloat();

// --- 5.2 SAVI (Soil Adjusted Vegetation Index) ---
// Corrects NDVI for bare soil background in sparse vegetation
// Better for dense urban areas with low vegetation cover
// L factor = 0.5 (standard for intermediate vegetation density)
var SAVI = L9.expression(
  '((NIR - RED) / (NIR + RED + 0.5)) * 1.5',
  {NIR: L9.select('SR_B5'), RED: L9.select('SR_B4')}
).rename('SAVI').toFloat();

// --- 5.3 NDBI ---
// Sresto et al. (2022): r = 0.60-0.78 in Dhaka
var NDBI = L9.normalizedDifference(['SR_B6','SR_B5'])
  .rename('NDBI').toFloat();

// --- 5.4 MNDWI ---
// Ramaiah et al. (2020): r = -0.83
var MNDWI = L9.normalizedDifference(['SR_B3','SR_B6'])
  .rename('MNDWI').toFloat();

// --- 5.5 BSI (Bare Soil Index) ---
// Sresto et al. (2022): r = 0.46-0.49 in Dhaka
var BSI = L9.expression(
  '((SWIR1 + RED) - (NIR + BLUE)) / ((SWIR1 + RED) + (NIR + BLUE))',
  {
    SWIR1: L9.select('SR_B6'),
    RED  : L9.select('SR_B4'),
    NIR  : L9.select('SR_B5'),
    BLUE : L9.select('SR_B2')
  }
).rename('BSI').toFloat();

// --- 5.6 IBI (Index-based Built-up Index) ---
// Xu (2008) — combines NDBI, MNDWI, SAVI
// IBI = [2*SWIR1/(SWIR1+NIR) - (NIR/(NIR+RED) + GREEN/(GREEN+SWIR1))]
//       / [2*SWIR1/(SWIR1+NIR) + (NIR/(NIR+RED) + GREEN/(GREEN+SWIR1))]
var IBI_num = L9.expression(
  '(2*SWIR1/(SWIR1+NIR)) - (NIR/(NIR+RED) + GREEN/(GREEN+SWIR1))',
  {
    SWIR1: L9.select('SR_B6'),
    NIR  : L9.select('SR_B5'),
    RED  : L9.select('SR_B4'),
    GREEN: L9.select('SR_B3')
  }
);
var IBI_den = L9.expression(
  '(2*SWIR1/(SWIR1+NIR)) + (NIR/(NIR+RED) + GREEN/(GREEN+SWIR1))',
  {
    SWIR1: L9.select('SR_B6'),
    NIR  : L9.select('SR_B5'),
    RED  : L9.select('SR_B4'),
    GREEN: L9.select('SR_B3')
  }
);
var IBI = IBI_num.divide(IBI_den)
  .rename('IBI').toFloat();

// --- 5.7 NDBSI (New Difference Built Soil Index) ---
// Captures urban surface properties that standard BSI misses
// Hoang et al. (2025) — augmented bare soil index
// Formula: (SWIR2 + RED - NIR - BLUE) / (SWIR2 + RED + NIR + BLUE)
var NDBSI = L9.expression(
  '(SWIR2 + RED - NIR - BLUE) / (SWIR2 + RED + NIR + BLUE)',
  {
    SWIR2: L9.select('SR_B7'),
    RED  : L9.select('SR_B4'),
    NIR  : L9.select('SR_B5'),
    BLUE : L9.select('SR_B2')
  }
).rename('NDBSI').toFloat();

// Visualize key indices
Map.addLayer(NDVI,  {min:-0.2, max:0.6, palette:['red','white','green']}, 'NDVI');
Map.addLayer(NDBI,  {min:-0.3, max:0.3, palette:['blue','white','red']},  'NDBI');
Map.addLayer(IBI,   {min:-0.5, max:0.5, palette:['blue','white','red']},  'IBI');
Map.addLayer(MNDWI, {min:-0.3, max:0.3, palette:['red','white','blue']},  'MNDWI');


// ============================================================
// 6. SURFACE ALBEDO
// ============================================================
// Liang (2001) five-band narrow-to-broadband formula
// a = 0.356b2 + 0.130b4 + 0.373b5 + 0.085b6 + 0.072b7 - 0.0018
// Naegeli et al. (2017); Traversa et al. (2021)
// Dominant LST driver: 80.3% importance in summer
// (Mansourmoghaddam et al., 2024)

var Albedo = L9.expression(
  '0.356*b2 + 0.130*b4 + 0.373*b5 + 0.085*b6 + 0.072*b7 - 0.0018',
  {
    b2: L9.select('SR_B2'),
    b4: L9.select('SR_B4'),
    b5: L9.select('SR_B5'),
    b6: L9.select('SR_B6'),
    b7: L9.select('SR_B7')
  }
).rename('Albedo').toFloat();

Map.addLayer(
  Albedo,
  {min:0.05, max:0.35, palette:['black','gray','white']},
  'Albedo'
);


// ============================================================
// 7. IMPERVIOUS SURFACE FRACTION (GHS-BUILT-S)
// ============================================================
// GHS-BUILT-S 2020 epoch
// MAE = 6% of grid-cell area (Pesaresi et al., 2024)
// ISF exerts greatest warming across all seasons (Wang et al., 2024)

var ISF = ee.ImageCollection('JRC/GHSL/P2023A/GHS_BUILT_S')
  .filterBounds(dcc)
  .sort('system:time_start', false)
  .first()
  .select('built_surface')
  .divide(10000)
  .rename('ISF')
  .toFloat()
  .resample('bilinear')
  .reproject({crs: 'EPSG:32645', scale: 30})
  .clip(dcc);

Map.addLayer(
  ISF,
  {min:0, max:1, palette:['white','orange','darkred']},
  'Impervious Surface Fraction'
);


// ============================================================
// 8. DISTANCE TO NEAREST WATER BODY
// ============================================================

var water_mask = MNDWI.gt(0.0);

// ee.Image.distance() computes Euclidean distance to nearest
// non-zero pixel — so we pass the water mask directly
var Dist_Water = water_mask
  .distance(ee.Kernel.euclidean(5000, 'meters'))
  .rename('Dist_Water')
  .toFloat()
  .unmask(5000)
  .clip(dcc);

Map.addLayer(
  Dist_Water,
  {min:0, max:2000, palette:['blue','cyan','yellow','red']},
  'Distance to Water (m)'
);


// ============================================================
// 9. GREENSPACE DENSITY
// ============================================================
// Proportion of pixels with NDVI > 0.3 within 150m radius
// Hoang et al. (2025) — greenspace density improves
// LST prediction alongside built-up density
// 150m radius = 5 pixels at 30m resolution

var green_binary = NDVI.gt(0.3).toFloat();

var GS_Density = green_binary
  .focalMean({
    radius: 5,
    kernelType: 'circle',
    units: 'pixels'
  })
  .rename('GS_Density')
  .toFloat()
  .clip(dcc);

Map.addLayer(
  GS_Density,
  {min:0, max:1, palette:['red','yellow','green']},
  'Greenspace Density'
);


// ============================================================
// 10. BUILDING DENSITY (OSM uploaded asset)
// ============================================================
// Derived from OSM building footprints in notebook 01
// Meng et al. (2025); Pesaresi et al. (2024)

var BD = ee.Image(
  'projects/nice-particle-502420-h5/assets/building_density_30m'
).rename('BD').toFloat().clip(dcc);

Map.addLayer(
  BD,
  {min:0, max:1, palette:['white','orange','darkred']},
  'Building Density (OSM)'
);


// ============================================================
// 11. ROAD DENSITY (OSM KDE uploaded asset)
// ============================================================
// Derived from OSM road network KDE in notebook 01
// Gercek & Guven (2023); Meng et al. (2025)

var RD = ee.Image(
  'projects/nice-particle-502420-h5/assets/road_density_30m'
).rename('RD').toFloat().clip(dcc);

Map.addLayer(
  RD,
  {min:0, max:1, palette:['white','steelblue','darkblue']},
  'Road Density (OSM KDE)'
);


// ============================================================
// 12. POPULATION DENSITY (WorldPop 2020)
// ============================================================
// Fix applied: .unmask(0) fills null pixels within AOI with zero
// mosaic() ensures full DCC coverage
// Delina et al. (2025)

var POP = ee.ImageCollection('WorldPop/GP/100m/pop')
  .filter(ee.Filter.eq('country', 'BGD'))
  .filter(ee.Filter.eq('year', 2020))
  .mosaic()
  .select('population')
  .rename('POP')
  .toFloat()
  .unmask(0)
  .clip(dcc);

Map.addLayer(
  POP,
  {min:0, max:3000, palette:['white','yellow','orange','red']},
  'Population Density (WorldPop)'
);

print('POP statistics:', POP.reduceRegion({
  reducer  : ee.Reducer.mean()
    .combine(ee.Reducer.min(),    '', true)
    .combine(ee.Reducer.max(),    '', true),
  geometry : dcc,
  scale    : 100,
  maxPixels: 1e9
}));


// ============================================================
// 13. STACK ALL 16 BANDS (LST + 15 features)
// ============================================================

var stack = LST
  .addBands(NDVI)
  .addBands(SAVI)
  .addBands(NDBI)
  .addBands(MNDWI)
  .addBands(BSI)
  .addBands(IBI)
  .addBands(NDBSI)
  .addBands(Albedo)
  .addBands(ISF)
  .addBands(Dist_Water)
  .addBands(GS_Density)
  .addBands(BD)
  .addBands(RD)
  .addBands(POP)
  .toFloat();

print('Full stack band names:', stack.bandNames());
print('Expected: LST, NDVI, SAVI, NDBI, MNDWI, BSI, IBI, NDBSI, Albedo, ISF, Dist_Water, GS_Density, BD, RD, POP');

print('Pixel count per band:', stack.reduceRegion({
  reducer  : ee.Reducer.count(),
  geometry : dcc,
  scale    : 30,
  maxPixels: 1e9
}));

print('Min per band:', stack.reduceRegion({
  reducer  : ee.Reducer.min(),
  geometry : dcc,
  scale    : 30,
  maxPixels: 1e9
}));

print('Max per band:', stack.reduceRegion({
  reducer  : ee.Reducer.max(),
  geometry : dcc,
  scale    : 30,
  maxPixels: 1e9
}));


// ============================================================
// 14. EXPORT FULL STACK AS GEOTIFF
// ============================================================

Export.image.toDrive({
  image        : stack,
  description  : 'dhaka_full_stack_2025',
  folder       : 'JSTS_Dhaka',
  region       : dcc,
  scale        : 30,
  crs          : 'EPSG:32645',
  maxPixels    : 1e9,
  fileFormat   : 'GeoTIFF',
  formatOptions: {cloudOptimized: true}
});

print('Export task submitted: dhaka_full_stack_2025_v2');
print('Go to Tasks tab and click RUN');


// ============================================================
// 15. LANDSAT 9 ONLY CHANGE DETECTION 2023-2025
// ============================================================
// Same-sensor analysis eliminates cross-calibration bias
// Landsat 8/9 cross-sensor bias: mean 0.08K, RMSE 1.04K
// (Meng et al. 2022; Eon et al. 2023)
// Using Landsat 9 for both years removes this uncertainty

// Landsat 9 — 2023 pre-monsoon baseline
var L9_2023_col = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2')
  .filterBounds(dcc)
  .filterDate('2023-03-01', '2023-07-31')
  .filter(ee.Filter.lt('CLOUD_COVER', 20));

print('Landsat 9 scenes (2023):', L9_2023_col.size());
print('Scene dates 2023:', L9_2023_col.aggregate_array('DATE_ACQUIRED'));

var L9_2023 = L9_2023_col
  .map(applyScaleFactors)
  .median()
  .clip(dcc);

// NDVI 2023
var NDVI_2023 = L9_2023
  .normalizedDifference(['SR_B5','SR_B4'])
  .rename('NDVI_2023')
  .toFloat();

// LST 2023
var LST_2023 = L9_2023
  .select('ST_B10')
  .subtract(273.15)
  .rename('LST_2023')
  .toFloat();

// NDVI 2025 and LST 2025 already computed above
var NDVI_2025 = NDVI.rename('NDVI_2025').toFloat();
var LST_2025  = LST.rename('LST_2025').toFloat();

// Change layers
var NDVI_change = NDVI_2025
  .subtract(NDVI_2023)
  .rename('NDVI_change')
  .toFloat();

var LST_change = LST_2025
  .subtract(LST_2023)
  .rename('LST_change')
  .toFloat();

// Visualize
Map.addLayer(
  NDVI_change,
  {min:-0.3, max:0.3, palette:['red','white','darkgreen']},
  'NDVI Change 2023-2025 (L9 only)'
);
Map.addLayer(
  LST_change,
  {min:-5, max:5, palette:['blue','white','red']},
  'LST Change 2023-2025 (L9 only)'
);

// Validation candidates: DELTA NDVI > 0.05 AND DELTA LST < -1.0
// Threshold adjusted for 2-year window
// Lower NDVI threshold (0.05 vs 0.10) — smaller signal in 2 years
// Bai et al. (2025) — majority of LST changes occur at NDVI 0.08-0.25
var greening = NDVI_change.gt(0.05);
var cooling  = LST_change.lt(-1.0);
var val_zones = greening.and(cooling).selfMask();

Map.addLayer(
  val_zones,
  {palette:['FF00FF']},
  'Validation Candidates L9 (NDVI>0.05 AND LST<-1C)'
);

print('NDVI change statistics (2023-2025):', NDVI_change.reduceRegion({
  reducer  : ee.Reducer.mean()
    .combine(ee.Reducer.min(),    '', true)
    .combine(ee.Reducer.max(),    '', true)
    .combine(ee.Reducer.stdDev(), '', true),
  geometry : dcc,
  scale    : 30,
  maxPixels: 1e9
}));

print('LST change statistics (2023-2025):', LST_change.reduceRegion({
  reducer  : ee.Reducer.mean()
    .combine(ee.Reducer.min(),    '', true)
    .combine(ee.Reducer.max(),    '', true)
    .combine(ee.Reducer.stdDev(), '', true),
  geometry : dcc,
  scale    : 30,
  maxPixels: 1e9
}));

print('Validation candidate pixels:', val_zones.reduceRegion({
  reducer  : ee.Reducer.count(),
  geometry : dcc,
  scale    : 30,
  maxPixels: 1e9
}));


// ============================================================
// 16. EXPORT CHANGE RASTER (Landsat 9 only)
// ============================================================

var change_stack = NDVI_2023
  .addBands(NDVI_2025)
  .addBands(NDVI_change)
  .addBands(LST_2023)
  .addBands(LST_2025)
  .addBands(LST_change)
  .toFloat();

print('Change stack bands:', change_stack.bandNames());

Export.image.toDrive({
  image        : change_stack,
  description  : 'dhaka_ndvi_lst_change_L9_2023_2025',
  folder       : 'JSTS_Dhaka',
  region       : dcc,
  scale        : 30,
  crs          : 'EPSG:32645',
  maxPixels    : 1e9,
  fileFormat   : 'GeoTIFF',
  formatOptions: {cloudOptimized: true}
});

print('Export task submitted: dhaka_ndvi_lst_change_L9_2023_2025');
print('Go to Tasks tab and click RUN on both tasks.');


// ============================================================
// 17. BAND REGISTER
// ============================================================

print('');
print('====== FULL STACK v2 BAND REGISTER ======');
print('Band 01: LST        — Land Surface Temperature (C)');
print('Band 02: NDVI       — Normalized Difference Vegetation Index');
print('Band 03: SAVI       — Soil Adjusted Vegetation Index');
print('Band 04: NDBI       — Normalized Difference Built-up Index');
print('Band 05: MNDWI      — Modified Normalized Difference Water Index');
print('Band 06: BSI        — Bare Soil Index');
print('Band 07: IBI        — Index-based Built-up Index (Xu 2008)');
print('Band 08: NDBSI      — New Difference Bare Soil Index');
print('Band 09: Albedo     — Broadband Shortwave Albedo (Liang 2001)');
print('Band 10: ISF        — Impervious Surface Fraction (GHS-BUILT-S)');
print('Band 11: Dist_Water — Distance to nearest water body (m)');
print('Band 12: GS_Density — Greenspace density (NDVI>0.3, 150m)');
print('Band 13: BD         — Building Density (OSM footprints)');
print('Band 14: RD         — Road Density (OSM KDE)');
print('Band 15: POP        — Population Density (WorldPop 2020)');
print('==========================================');
print('CRS   : EPSG:32645 (UTM Zone 45N)');
print('Scale : 30m');
print('Period: March-July 2025 pre-monsoon composite');
print('==========================================');
print('');
print('====== CHANGE RASTER BAND REGISTER ======');
print('Band 01: NDVI_2023   — NDVI Landsat 9 2023');
print('Band 02: NDVI_2025   — NDVI Landsat 9 2025');
print('Band 03: NDVI_change — NDVI difference 2025 minus 2023');
print('Band 04: LST_2023    — LST Landsat 9 2023 (C)');
print('Band 05: LST_2025    — LST Landsat 9 2025 (C)');
print('Band 06: LST_change  — LST difference 2025 minus 2023 (C)');
print('==========================================');