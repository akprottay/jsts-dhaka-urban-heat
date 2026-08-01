# Spatial Heterogeneity of Urban Thermal Sensitivity: A Jacobian-Based Comparison with TreeSHAP Attribution in Dhaka City Corporation, Bangladesh

[![Python 3.11](https://img.shields.io/badge/Python-3.11-blue.svg)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Status: Under Review](https://img.shields.io/badge/Status-Under%20Review-orange.svg)]()
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.21739014.svg)](https://doi.org/10.5281/zenodo.21739014)

> **Ahad Kanak Prottay**
> Urban and Rural Planning Discipline, Khulna University, Bangladesh
> ORCID: [0009-0000-6265-5190](https://orcid.org/0009-0000-6265-5190)
> Email: murp250410@ku.ac.bd

---

## Overview

This repository contains the complete analytical pipeline for the paper submitted to **Environmental Research Letters (IOP Publishing, Q1)**. The study introduces the **Jacobian-based Spatial Thermal Sensitivity (JSTS) framework**, which compares pixel-level MLP backpropagation gradient sensitivity with XGBoost TreeSHAP distributional attribution for urban land surface temperature (LST) driver identification across Dhaka City Corporation, Bangladesh.

### Principal Finding

Jacobian and TreeSHAP dominant driver maps **disagreed in 76.0% of 338,688 analysis pixels** despite models with nearly identical predictive performance (XGBoost R² = 0.421, MLP R² = 0.405). Disagreement zones were significantly spatially clustered (Global Moran's I = 0.093, p = 0.001), confirming that interpretation method choice produces spatially structured — not random — divergence in urban thermal attribution.

---

## Repository Contents

```
jsts-dhaka-urban-heat/
│
├── notebooks/                         # Analysis pipeline — run in order
│   ├── 01_osm_preprocessing.ipynb     # OSM building and road preprocessing
│   ├── 02_data_preparation.ipynb      # GEE export, VIF screening, feature selection
│   ├── 03_model_training.ipynb        # XGBoost Bayesian optimisation, spatial CV
│   ├── 03b_mlp_training.ipynb         # MLP training, spatial CV
│   ├── 04_jacobian_computation.ipynb  # MLP backpropagation Jacobian
│   ├── 05_shap_computation.ipynb      # TreeSHAP computation
│   ├── 06_comparison_analysis.ipynb   # Disagreement, Moran's I, cooling potential
│   ├── 07_spatial_analysis.ipynb      # Kruskal-Wallis, directional validation
│   └── 08_sensitivity_analysis.ipynb  # Robustness across feature subsets
│
├── gee_scripts/
│   └── 01 full stack export.js        # Google Earth Engine Landsat 9 export script
│
├── outputs/
│   ├── figures/                       # Publication figures (TIFF, 300/600 DPI)
│   │   ├── Figure_01_study_area_framework.tif
│   │   ├── Figure_02_dominant_driver_maps.tif
│   │   ├── Figure_03_disagreement_moran.tif
│   │   ├── Figure_04_jacobian_sensitivity_maps.tif
│   │   ├── Figure_05_sensitivity_validation.tif
│   │   ├── Figure_S1 to Figure_S9 (supplementary TIFs)
│   │   └── [diagnostic PNGs from each notebook]
│   │
│   └── maps/                          # GeoTIFF output maps (30 m, UTM Zone 45N)
│       ├── dominant_driver_jacobian.tif
│       ├── dominant_driver_shap.tif
│       ├── jacobian_NDVI.tif ... jacobian_POP.tif    (11 files)
│       ├── shap_NDVI.tif ... shap_POP.tif            (11 files)
│       ├── cooling_potential_ndvi010.tif
│       └── intervention_recommendation.tif
│
├── shapefiles/
│   └── Ward/                          # Dhaka City Corporation 86-ward boundary
│       └── Ward.shp / .shx / .dbf / .prj / .cpg
│
├── README.md
└── .gitignore
```

> **Note:** The `data/` folder (raw GeoTIFF exports, processed NumPy arrays, trained model files) is archived on Zenodo. See the **Data** section below.

---

## Analytical Pipeline

Each notebook saves outputs to `data/processed/` for the next notebook to load. Run them strictly in order.

```
01_osm_preprocessing
    └─► building_density_30m.tif, road_density_30m.tif

02_data_preparation
    └─► dhaka_analysis_df.csv, dhaka_analysis_df_scaled.csv,
        spatial_blocks.csv, scaler.pkl

03_model_training  +  03b_mlp_training
    └─► xgb_model.pkl, mlp_model.pt, mlp_model_full.pkl

04_jacobian_computation
    └─► jacobian_matrix.npy, dominant_driver_jacobian.npy,
        jacobian_*.tif (11 maps)

05_shap_computation
    └─► shap_matrix.npy, dominant_driver_shap.npy,
        shap_*.tif (11 maps)

06_comparison_analysis
    └─► disagreement_map.npy, cooling_potential.npy,
        cooling_potential_ndvi010.tif, intervention_recommendation.tif

07_spatial_analysis
    └─► zone_statistics.csv, dhaka_validation_df.csv

08_sensitivity_analysis
    └─► sensitivity_results.csv
```

---

## Methods at a Glance

| Item | Details |
|---|---|
| Study area | Dhaka City Corporation, 86 wards, 306.38 km² |
| Imagery | Landsat 9 Collection 2, pre-monsoon median composite (Mar–Jul 2025) |
| Resolution | 30 m, UTM Zone 45N (EPSG:32645) |
| Valid pixels | 338,688 |
| Predictors | 11: NDVI, MNDWI, BSI, IBI, Albedo, ISF, Dist_Water, GS_Density, BD, RD, POP |
| XGBoost CV | Spatial block CV, R² = 0.421, RMSE = 1.958 °C |
| MLP CV | Spatial block CV, R² = 0.405, RMSE = 1.985 °C |
| Disagreement | 76.0% of pixels, Moran's I = 0.093 (p = 0.001) |
| Validation | Same-sensor Landsat 9 ΔLST, n = 73,868, r = −0.243 |
| Random seed | 42 (all models and splits) |

---

## Requirements

```
Python 3.11
numpy
pandas
geopandas
rasterio
scikit-learn
xgboost
torch
shap
scipy
matplotlib
esda
libpysal
scikit-optimize
```

Install all at once:

```bash
pip install numpy pandas geopandas rasterio scikit-learn xgboost torch shap scipy matplotlib esda libpysal scikit-optimize
```

---

## Data

Large files (raw GeoTIFF exports, NumPy arrays, trained models) are archived on Zenodo:

**https://doi.org/10.5281/zenodo.21739014**

Download and extract `data.zip` from Zenodo and place the contents as follows before running the notebooks:

```
data/
├── processed/
│   ├── jacobian_matrix.npy
│   ├── shap_matrix.npy
│   ├── dominant_driver_jacobian.npy
│   ├── dominant_driver_shap.npy
│   ├── disagreement_map.npy
│   ├── cooling_potential.npy
│   ├── dhaka_analysis_df.csv
│   ├── dhaka_analysis_df_scaled.csv
│   ├── dhaka_validation_df.csv
│   ├── spatial_blocks.csv
│   ├── zone_statistics.csv
│   ├── sensitivity_results.csv
│   ├── xgb_model.pkl
│   ├── mlp_model.pt
│   ├── scaler.pkl
│   └── raster_meta.pkl
│
└── raw/
    ├── gee_exports/
    │   ├── dhaka_full_stack_2025.tif
    │   └── dhaka_ndvi_lst_change_L9_2023_2025.tif
    └── osm/
        ├── dhaka_buildings.gpkg
        └── dhaka_roads.gpkg
```

---

## How to Reproduce

1. Clone this repository
   ```bash
   git clone https://github.com/akprottay/jsts-dhaka-urban-heat.git
   ```

2. Install dependencies
   ```bash
   pip install numpy pandas geopandas rasterio scikit-learn xgboost torch shap scipy matplotlib esda libpysal scikit-optimize
   ```

3. Download `data.zip` from [Zenodo](https://doi.org/10.5281/zenodo.21739014), extract, and place files as shown above

4. Run the GEE script (`gee_scripts/01 full stack export.js`) in [Google Earth Engine](https://code.earthengine.google.com/) — or skip this step if using the pre-exported raster from Zenodo

5. Run notebooks **01 through 08** in order

---

## Feature Index Reference

The dominant driver rasters (`dominant_driver_jacobian.tif`, `dominant_driver_shap.tif`) store integer values 0–10:

| Index | Feature | Description |
|---|---|---|
| 0 | NDVI | Normalised Difference Vegetation Index |
| 1 | MNDWI | Modified Normalised Difference Water Index |
| 2 | BSI | Bare Soil Index |
| 3 | IBI | Index-based Built-up Index |
| 4 | Albedo | Broadband Shortwave Albedo |
| 5 | ISF | Impervious Surface Fraction (GHS-BUILT-S) |
| 6 | Dist_Water | Distance to Nearest Water Body |
| 7 | GS_Density | Greenspace Density (NDVI > 0.3, 150 m radius) |
| 8 | BD | Building Density (OpenStreetMap) |
| 9 | RD | Road Density (OpenStreetMap) |
| 10 | POP | Population Density (WorldPop 2020) |

---

## Citation

> Prottay, A. K. (under review). Spatial Heterogeneity of Urban Thermal Sensitivity: A Jacobian-Based Comparison with TreeSHAP Attribution in Dhaka City Corporation, Bangladesh. *Environmental Research Letters*.

> Prottay, A. K. (2025). Data and Code Archive: Spatial Heterogeneity of Urban Thermal Sensitivity — JSTS Framework, Dhaka City Corporation, Bangladesh [Dataset]. Zenodo. https://doi.org/10.5281/zenodo.21739014

---

## License

Released under the [MIT License](LICENSE). Free to use, adapt, and build upon with attribution.

---

## Contact

**Ahad Kanak Prottay**
Urban and Rural Planning Discipline, Khulna University, Khulna 9208, Bangladesh
murp250410@ku.ac.bd | [ORCID: 0009-0000-6265-5190](https://orcid.org/0009-0000-6265-5190)
