# Spatial Heterogeneity of Urban Thermal Sensitivity: A Jacobian-Based Comparison with TreeSHAP Attribution in Dhaka City Corporation, Bangladesh

[![Python 3.11](https://img.shields.io/badge/Python-3.11-blue.svg)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Status: Under Review](https://img.shields.io/badge/Status-Under%20Review-orange.svg)]()

> **Ahad Kanak Prottay**  
> Urban and Rural Planning Discipline, Khulna University, Bangladesh  
> ORCID: [0009-0000-6265-5190](https://orcid.org/0009-0000-6265-5190)  
> Email: murp250410@ku.ac.bd

---

## Overview

This repository contains the complete analytical pipeline, processed data, and publication-quality figures for the paper submitted to **Environmental Research Letters (IOP Publishing, Q1)**.

The study introduces the **Jacobian-based Spatial Thermal Sensitivity (JSTS) framework**, which compares pixel-level gradient sensitivity maps derived from MLP backpropagation with TreeSHAP distributional attribution maps for urban land surface temperature (LST) driver identification across Dhaka City Corporation (DCC), Bangladesh.

### Key Finding

Jacobian and TreeSHAP dominant driver maps **disagreed in 76.0% of pixels** (257,404 of 338,688) despite models with nearly identical predictive performance (XGBoost R² = 0.421, MLP R² = 0.405). Disagreement zones were significantly spatially clustered (Global Moran's I = 0.093, p = 0.001), indicating that interpretation method choice produces spatially structured divergence rather than random noise.

---

## Repository Structure

```
jsts-dhaka-urban-heat/
│
├── notebooks/                        # Analysis pipeline (run in order)
│   ├── 01_osm_preprocessing.ipynb    # OSM building and road preprocessing
│   ├── 02_data_preparation.ipynb     # GEE export, VIF screening, feature selection
│   ├── 03_model_training.ipynb       # XGBoost Bayesian optimisation, spatial CV
│   ├── 03b_mlp_training.ipynb        # MLP training, spatial CV
│   ├── 04_jacobian_computation.ipynb # MLP backpropagation Jacobian
│   ├── 05_shap_computation.ipynb     # TreeSHAP computation
│   ├── 06_comparison_analysis.ipynb  # Disagreement, Moran's I, cooling potential
│   ├── 07_spatial_analysis.ipynb     # Kruskal-Wallis, directional validation
│   └── 08_sensitivity_analysis.ipynb # Robustness across feature subsets
│
├── gee_scripts/
│   └── 02 full stack export.js       # Google Earth Engine export script
│
├── data/
│   ├── processed/                    # Pipeline outputs (CSVs, NPY, models)
│   │   ├── dhaka_analysis_df.csv
│   │   ├── dhaka_analysis_df_scaled.csv
│   │   ├── dhaka_validation_df.csv
│   │   ├── spatial_blocks.csv
│   │   ├── jacobian_df.csv
│   │   ├── shap_df.csv
│   │   ├── zone_statistics.csv
│   │   ├── sensitivity_results.csv
│   │   ├── jacobian_matrix.npy       # (338,688 × 11) Jacobian values
│   │   ├── shap_matrix.npy           # (338,688 × 11) SHAP values
│   │   ├── dominant_driver_jacobian.npy
│   │   ├── dominant_driver_shap.npy
│   │   ├── disagreement_map.npy
│   │   ├── cooling_potential.npy
│   │   ├── building_density_30m.tif
│   │   ├── road_density_30m.tif
│   │   ├── xgb_model.pkl             # Trained XGBoost model
│   │   ├── mlp_model.pt              # Trained MLP (PyTorch)
│   │   ├── mlp_model_full.pkl
│   │   ├── scaler.pkl                # StandardScaler
│   │   └── raster_meta.pkl           # Raster metadata for reconstruction
│   │
│   └── raw/
│       ├── gee_exports/
│       │   ├── dhaka_full_stack_2025.tif          # Landsat 9 multiband composite
│       │   └── dhaka_ndvi_lst_change_L9_2023_2025.tif  # Validation change raster
│       └── osm/
│           ├── dhaka_buildings.gpkg
│           └── dhaka_roads.gpkg
│
├── outputs/
│   ├── figures/                      # Publication figures (TIFF) and diagnostic plots (PNG)
│   │   ├── Figure_01_study_area_framework.tif
│   │   ├── Figure_02_dominant_driver_maps.tif
│   │   ├── Figure_03_disagreement_moran.tif
│   │   ├── Figure_04_jacobian_sensitivity_maps.tif
│   │   ├── Figure_05_sensitivity_validation.tif
│   │   ├── Figure_S1_landsat9_false_colour.tif
│   │   ├── Figure_S2_xgboost_cv_performance.tif
│   │   ├── Figure_S3_mlp_training_curves.tif
│   │   ├── Figure_S4_shap_spatial_maps.tif
│   │   ├── Figure_S5_cooling_potential.tif
│   │   ├── Figure_S7_kruskal_wallis_boxplots.tif
│   │   ├── Figure_S8_sensitivity_subsets.tif
│   │   ├── Figure_S9_intervention_recommendation.tif
│   │   └── [diagnostic PNGs from each notebook]
│   │
│   └── maps/                         # GeoTIFF output maps (30 m, UTM Zone 45N)
│       ├── dominant_driver_jacobian.tif
│       ├── dominant_driver_shap.tif
│       ├── jacobian_NDVI.tif ... jacobian_POP.tif  (11 files)
│       ├── shap_NDVI.tif ... shap_POP.tif          (11 files)
│       ├── cooling_potential_ndvi010.tif
│       ├── cooling_priority.tif
│       └── intervention_recommendation.tif
│
└── shapefiles/
    └── Ward/                         # Dhaka City Corporation 86-ward boundary
        ├── Ward.shp
        ├── Ward.shx
        ├── Ward.dbf
        ├── Ward.prj
        └── Ward.cpg
```

---

## Analytical Pipeline

The pipeline runs sequentially across nine notebooks. Each notebook saves its outputs to `data/processed/` or `outputs/` for the next notebook to load.

```
01_osm_preprocessing
    └─► building_density_30m.tif, road_density_30m.tif

02_data_preparation
    └─► dhaka_analysis_df.csv, dhaka_analysis_df_scaled.csv,
        spatial_blocks.csv, scaler.pkl

03_model_training
    └─► xgb_model.pkl, zone_statistics.csv

03b_mlp_training
    └─► mlp_model.pt, mlp_model_full.pkl, raster_meta.pkl

04_jacobian_computation
    └─► jacobian_matrix.npy, jacobian_df.csv,
        dominant_driver_jacobian.npy, jacobian_*.tif

05_shap_computation
    └─► shap_matrix.npy, shap_df.csv,
        dominant_driver_shap.npy, shap_*.tif

06_comparison_analysis
    └─► disagreement_map.npy, cooling_potential.npy,
        cooling_potential_ndvi010.tif, intervention_recommendation.tif

07_spatial_analysis
    └─► zone_statistics.csv (updated), dhaka_validation_df.csv

08_sensitivity_analysis
    └─► sensitivity_results.csv
```

---

## Methods Summary

| Component | Details |
|---|---|
| Study area | Dhaka City Corporation, 86 wards, 306.38 km², Bangladesh |
| Remote sensing | Landsat 9 Collection 2, pre-monsoon median composite (Mar–Jul 2025) |
| Resolution | 30 m, UTM Zone 45N (EPSG:32645) |
| Valid pixels | 338,688 |
| Predictors | 11 variables: NDVI, MNDWI, BSI, IBI, Albedo, ISF, Dist_Water, GS_Density, BD, RD, POP |
| XGBoost CV | Spatial block CV, R² = 0.421, RMSE = 1.958 °C |
| MLP CV | Spatial block CV, R² = 0.405, RMSE = 1.985 °C |
| SHAP method | Exact TreeSHAP (XGBoost) |
| Jacobian method | Backpropagation through MLP in evaluation mode |
| Disagreement | 76.0% of pixels, Global Moran's I = 0.093 (p = 0.001) |
| Validation | Same-sensor Landsat 9 ΔLST, 73,868 greening pixels, r = −0.243 |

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

Install all dependencies:

```bash
pip install numpy pandas geopandas rasterio scikit-learn xgboost torch shap scipy matplotlib esda libpysal scikit-optimize
```

---

## Data Sources

| Dataset | Source | Resolution |
|---|---|---|
| Landsat 9 Collection 2 | USGS via Google Earth Engine | 30 m |
| WorldPop 2020 population | WorldPop / University of Southampton | 100 m → 30 m |
| GHS-BUILT-S 2023 | European Commission JRC | 10 m → 30 m |
| Building footprints | OpenStreetMap | Vector |
| Road network | OpenStreetMap | Vector |
| Ward boundaries | Dhaka City Corporation (combined North + South) | Vector |

---

## How to Reproduce

1. Clone this repository
2. Install dependencies (see Requirements above)
3. Run the GEE script (`gee_scripts/02 full stack export.js`) in [Google Earth Engine](https://code.earthengine.google.com/) to export the Landsat 9 feature stack — or use the pre-exported raster in `data/raw/gee_exports/`
4. Run notebooks **01 through 08** in order
5. Publication figures are generated by `notebooks/10_publication_figures.ipynb` (separate figure notebook)

---

## Outputs Description

### GeoTIFF Maps (`outputs/maps/`)

All maps are in **UTM Zone 45N (EPSG:32645)**, 30 m resolution, covering the DCC extent.

| File | Description |
|---|---|
| `dominant_driver_jacobian.tif` | Integer raster: index of dominant Jacobian driver per pixel (0–10, corresponding to FEATS list) |
| `dominant_driver_shap.tif` | Integer raster: index of dominant SHAP driver per pixel |
| `jacobian_{FEAT}.tif` | Float raster: dLST/dXi (°C per standardised unit) for each of 11 features |
| `shap_{FEAT}.tif` | Float raster: SHAP value (°C contribution) for each of 11 features |
| `cooling_potential_ndvi010.tif` | Float raster: predicted ΔLST for NDVI +0.10 units |
| `intervention_recommendation.tif` | Integer raster: recommended intervention zone per pixel |

### Feature Index Reference

| Index | Feature | Description |
|---|---|---|
| 0 | NDVI | Normalised Difference Vegetation Index |
| 1 | MNDWI | Modified Normalised Difference Water Index |
| 2 | BSI | Bare Soil Index |
| 3 | IBI | Index-based Built-up Index |
| 4 | Albedo | Broadband Shortwave Albedo |
| 5 | ISF | Impervious Surface Fraction (GHS-BUILT-S) |
| 6 | Dist_Water | Distance to Nearest Water Body |
| 7 | GS_Density | Greenspace Density (NDVI > 0.3 within 150 m) |
| 8 | BD | Building Density (OpenStreetMap) |
| 9 | RD | Road Density (OpenStreetMap) |
| 10 | POP | Population Density (WorldPop 2020) |

---

## Citation

> Prottay, A. K. (under review). Spatial Heterogeneity of Urban Thermal Sensitivity: A Jacobian-Based Comparison with TreeSHAP Attribution in Dhaka City Corporation, Bangladesh. *Environmental Research Letters*.

This repository will be updated with the full citation, DOI, and any revisions following peer review.

---

## License

This repository is released under the [MIT License](LICENSE). You are free to use, adapt, and build upon this work with attribution.

---

## Contact

Ahad Kanak Prottay  
Urban and Rural Planning Discipline  
Khulna University, Khulna 9208, Bangladesh  
murp250410@ku.ac.bd  
[https://orcid.org/0009-0000-6265-5190](https://orcid.org/0009-0000-6265-5190)
