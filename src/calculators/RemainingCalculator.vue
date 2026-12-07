<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import renderMathInElement from 'katex/contrib/auto-render'
import PlotlyChart from '../components/PlotlyChart.vue'
import InfoTip from '../components/InfoTip.vue'
import { linspace } from '../engineering/numeric'
import { deepWaterWavelength } from '../engineering/waves/linearWave'
import { armourLayerChecks, beachSlope, bedShear, cercLongshoreTransport, compositeVerticalOvertopping, criticalSediment, depthLimitedBreaking, enclosedWindSetup, fallVelocity, fringeSetup, overtopping, pileMorison, pipelineStability, planarSetup, reefBallTransmission, rockSizing, rubbleReflection, sedimentDensity, settlingTime, submergedTransmission, toeArmourStability, verticalWallToeScour } from '../engineering/remaining'
import { downloadRemainingWorkbook, supportsRemainingWorkbook } from '../export/remainingWorkbooks'

export type RemainingId='wave-setup'|'fringe-setup'|'fall-velocity'|'bed-shear'|'critical-current'|'critical-shear'|'critical-orbital'|'beach-slope'|'sediment-density'|'wind-setup'|'rock-sizing'|'overtopping'|'submerged-breakwater'|'reef-balls'|'vertical-wall-scour'|'toe-armour'|'armour-layers'|'depth-breaking'|'rubble-reflection'|'longshore-transport'|'pile-loading'|'pipeline-stability'|'settling-time'|'eurotop-composite'
const props=defineProps<{id:RemainingId}>()
type Field={key:string;label:string;unit?:string;value:number;min?:number;max?:number;step?:number}
type Config={title:string;validation?:'Well established'|'Needs source review'|'Provisional';fields:Field[];calculate:(v:Record<string,number>)=>Record<string,number|string|boolean>;outputs:{key:string;label:string;unit?:string;digits?:number}[];background:string}
const configs:Record<RemainingId,Config>={
 'wave-setup':{title:'Wave Run-up & Setup on Beaches',fields:[['H','Deep Water Wave Height','m',1],['T','Wave Period','s',10],['beta','Beach Face Slope','',.05]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:0})),calculate:v=>planarSetup(v.H,v.T,v.beta),outputs:[{key:'iribarren',label:'Iribarren Number',digits:3},{key:'breakerType',label:'Breaker Type'},{key:'setup',label:'Wave Setup',unit:'m',digits:3},{key:'runup',label:'2% Runup',unit:'m',digits:3}],background:'The Iribarren number is $\\xi_0=\\beta/\\sqrt{H/L_0}$. Setup and 2% runup follow Stockdon et al. (2006), with separate dissipative ($\\xi_0<0.3$) and non-dissipative forms.'},
 'fringe-setup':{title:'Wind and Wave Setup on a Fringing Reef',fields:[['depth','Depth over Reef','m',.5],['H','Deep Water Wave Height','m',1],['T','Wave Period','s',10],['wind','Wind Speed','m/s',15],['width','Reef Width','m',300]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:0})),calculate:v=>fringeSetup(v.depth,v.H,v.T,v.wind,v.width),outputs:[{key:'waveSetup',label:'Wave Setup (Sánchez)',unit:'m',digits:3},{key:'windSetup',label:'Wind Setup (Sánchez)',unit:'m',digits:3}],background:'Wave setup is $\\eta_w=\\max[-0.18h+0.48\\log_{10}(H_s^2T_p)-5.53H_s/T_p^2,0]$. Wind setup uses a wind-speed-dependent drag coefficient and reef width.'},
 'fall-velocity':{title:'Fall Velocity (Non-Cohesive Sediment)',fields:[{key:'d',label:'Particle Diameter',unit:'m',value:.0003,min:.000001},{key:'rhoS',label:'Density of Particle',unit:'kg/m³',value:2650,min:1},{key:'rho',label:'Density of Fluid',unit:'kg/m³',value:1027,min:1}],calculate:v=>({...fallVelocity(v.d,v.rhoS,v.rho),millimetres:v.d*1000,microns:v.d*1e6}),outputs:[{key:'millimetres',label:'Grain Diameter',unit:'mm',digits:3},{key:'microns',label:'Grain Diameter',unit:'µm',digits:1},{key:'fentonChurch',label:'Fall Velocity (Ferguson & Church)',unit:'m/s',digits:4},{key:'soulsby',label:'Fall Velocity (Soulsby)',unit:'m/s',digits:4}],background:'Two established settling-velocity formulations are shown: Ferguson & Church (2004) and Soulsby (1997). Both account for relative density, gravity, grain diameter and water viscosity.'},
 'bed-shear':{title:'Bed Shear Stress (Waves and Currents)',fields:[['H','Wave Height','m',2],['T','Wave Period','s',8],['phi','Wave–Current Angle','deg',45],['U','Depth-Averaged Current Speed','m/s',.5],['z0','Bed Roughness Length','m',.002],['depth','Water Depth','m',50],['rho','Water Density','kg/m³',1027]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:0})),calculate:v=>bedShear(v.H,v.T,v.phi,v.U,v.z0,v.depth,v.rho),outputs:[{key:'uw',label:'Bed Orbital Velocity',unit:'m/s',digits:3},{key:'A',label:'Orbital Semi-Excursion',unit:'m',digits:3},{key:'cd',label:'Drag Coefficient',digits:6},{key:'fw',label:'Wave Friction Factor',digits:6},{key:'tauC',label:'Current-Only Shear Stress',unit:'N/m²',digits:4},{key:'tauW',label:'Wave-Only Shear Stress',unit:'N/m²',digits:4},{key:'tauM',label:'Mean Combined Shear Stress',unit:'N/m²',digits:4},{key:'tauMax',label:'Maximum Combined Shear Stress',unit:'N/m²',digits:4}],background:'Combined wave–current shear stress uses the simple DATA13 method of Soulsby (1997), assuming rough turbulent flow. $\\tau_c=\\rho C_DU^2$ and $\\tau_w=\\tfrac12\\rho f_wU_w^2$.'},
 'critical-current':{title:'Critical Depth Averaged Current Speed (Non-Cohesive)',fields:[{key:'d',label:'Median Grain Size',unit:'m',value:.0001},{key:'depth',label:'Water Depth',unit:'m',value:10},{key:'rhoS',label:'Particle Density',unit:'kg/m³',value:2650},{key:'rho',label:'Fluid Density',unit:'kg/m³',value:1027}],calculate:v=>criticalSediment(v.d,v.depth,10,v.rhoS,v.rho),outputs:[{key:'dStar',label:'D*',digits:2},{key:'current',label:'Critical Depth-Averaged Current Speed',unit:'m/s',digits:3}],background:'The threshold current follows Soulsby (1997): $\\bar U_{cr}=7(h/d_{50})^{1/7}[g(s-1)d_{50}f(D_*)]^{1/2}$.'},
 'critical-shear':{title:'Critical Bed Shear Stress (Non-Cohesive)',fields:[{key:'d',label:'Grain Size',unit:'m',value:.0002},{key:'rhoS',label:'Particle Density',unit:'kg/m³',value:2650},{key:'rho',label:'Fluid Density',unit:'kg/m³',value:1027}],calculate:v=>criticalSediment(v.d,10,10,v.rhoS,v.rho),outputs:[{key:'dStar',label:'D*',digits:2},{key:'shields',label:'Critical Shields Parameter',digits:4},{key:'shear',label:'Critical Bed Shear Stress',unit:'N/m²',digits:3}],background:'The critical Shields parameter is $\\theta_{cr}=0.30/(1+1.2D_*)+0.055[1-e^{-0.02D_*}]$, and $\\tau_{cr}=\\theta_{cr}g(\\rho_s-\\rho)d$.'},
 'critical-orbital':{title:'Critical Bed Orbital Velocity (Non-Cohesive)',fields:[{key:'d',label:'Grain Size',unit:'m',value:.0002},{key:'T',label:'Wave Period',unit:'s',value:10},{key:'rhoS',label:'Particle Density',unit:'kg/m³',value:2650},{key:'rho',label:'Fluid Density',unit:'kg/m³',value:1027}],calculate:v=>criticalSediment(v.d,10,v.T,v.rhoS,v.rho),outputs:[{key:'orbital',label:'Critical Bed Orbital Velocity',unit:'m/s',digits:3}],background:'Critical bed orbital velocity follows the piecewise Komar and Miller (1975) relationship for grains below and above 0.5 mm.'},
 'beach-slope':{title:'Beach-Face Slope by Grain Size',fields:[{key:'d',label:'Median Grain Size',unit:'m',value:.001,min:.000126}],calculate:v=>({slope:beachSlope(v.d)}),outputs:[{key:'slope',label:'Beach Slope',digits:3}],background:'Beach-face slope is estimated from median grain size using the empirical relationship in the original application: $\\beta=-0.178(d_{50,mm}-0.125)^{-0.187}+0.294$.'},
 'sediment-density':{title:'Sediment Density and Porosity',fields:[['sand','Percentage Sand','%',30],['silt','Percentage Silt','%',30],['clay','Percentage Clay','%',40],['rhoW','Water Density','kg/m³',1025],['rhoS','Specific Sediment Density','kg/m³',2650]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:0})),calculate:v=>sedimentDensity(v.sand,v.silt,v.clay,v.rhoW,v.rhoS),outputs:[{key:'dry',label:'Dry Bulk Density',unit:'kg/m³',digits:2},{key:'wet',label:'Wet Bulk Density',unit:'kg/m³',digits:2},{key:'porosity',label:'Porosity',digits:2}],background:'Dry density is a weighted empirical combination of sand, silt and clay fractions. Wet bulk density and porosity are then calculated from water and particle densities.'},
 'wind-setup':{title:'Wind Setup in an Enclosed Water Body',fields:[{key:'wind',label:'Wind Speed',unit:'m/s',value:25},{key:'depth',label:'Average Depth',unit:'m',value:1},{key:'fetch',label:'Fetch',unit:'m',value:4000}],calculate:v=>({setup:enclosedWindSetup(v.wind,v.depth,v.fetch)}),outputs:[{key:'setup',label:'Leeward Wind Setup',unit:'m',digits:3}],background:'Wind setup follows Saville (1952). The calculator reports the approximate rise at the leeward end, taken as one half of the total windward-to-leeward water-level difference for a rectangular basin.'},
 'rock-sizing':{title:'Rock Sizing for Double Layer Sea Dikes and Revetments',fields:[['H','Significant Wave Height','m',2.5],['periodType','Wave Period Characterisation','',1],['T','Wave Period','s',16],['rhoS','Rock Density','kg/m³',2700],['rhoW','Water Density','kg/m³',1025],['S','Damage Parameter','',2],['P','Notional Permeability','',.4],['duration','Storm Duration','hours',9.6],['alpha','Slope Angle','deg',14],['waveAngle','Wave Angle','deg',0],['safety','Safety Factor','',1.1],['depth','Depth at Toe','m',3]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:0})),calculate:v=>rockSizing(v.H,v.T,v.rhoS,v.rhoW,v.S,v.P,v.duration*3600/v.T,v.alpha,v.depth,v.waveAngle,v.safety,Boolean(v.periodType)),outputs:[{key:'xi',label:'Surf Similarity Parameter',digits:3},{key:'waves',label:'Number of Waves',digits:0},{key:'steepness',label:'Wave Steepness',digits:4},{key:'wavelength',label:'Deep Water Wavelength',unit:'m',digits:2},{key:'diameter',label:'Rock Diameter Dn50',unit:'m',digits:2}],background:'Nominal armour diameter follows Van der Meer (1988) for two-layer, non-overtopped rock slopes, including permeability, damage, storm duration, depth, obliquity and safety factors.'},
 'overtopping':{title:'Runup/Overtopping of Sea Dikes and Revetments',fields:[['H','Significant Wave Height at Toe','m',2.5],['T','Wave Period','s',9],['alpha','Slope Angle','deg',20],['waveAngle','Wave Angle','deg',0],['runupSafety','Runup Safety Factor','',1.1],['overtopSafety','Overtopping Safety Factor','',1.5],['rough','Slope Roughness Factor','',.9],['berm','Berm Factor','',1],['Rc','Crest Level Above SWL','m',8.5]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:0})),calculate:v=>overtopping(v.H,v.T,v.alpha,v.waveAngle,v.runupSafety,v.overtopSafety,v.rough,v.berm,v.Rc),outputs:[{key:'xi',label:'Surf Similarity Parameter',digits:3},{key:'runup',label:'2% Runup',unit:'m',digits:2},{key:'rate',label:'Overtopping Rate',unit:'litres/m/s',digits:4},{key:'percentage',label:'Percentage Overtopping',unit:'%',digits:2}],background:'Runup and mean overtopping discharge follow the EurOtop formulations used in the original application, including slope roughness, berm, wave-angle and safety factors.'},
 'submerged-breakwater':{title:'Wave Transmission over Submerged Breakwater',fields:[['H','Wave Height','m',2],['T','Wave Period','s',9.8],['depth','Submergence Depth','m',.5],['width','Reef Width','m',15],['d50','Core Median Rock Size','m',.5]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.000001})),calculate:v=>({...submergedTransmission(v.H,deepWaterWavelength(v.T),v.depth,v.width,v.d50),wavelength:deepWaterWavelength(v.T)}),outputs:[{key:'coefficient',label:'Transmission Coefficient',digits:2},{key:'reduction',label:'Wave Reduction',unit:'%',digits:0},{key:'wavelength',label:'Calculated Deep-Water Wavelength',unit:'m',digits:2},{key:'inRange',label:'Variables Within Calibration Range'}],background:'Transmission follows the empirical submerged-breakwater relationship used in the Shiny app. Wavelength is calculated from period as the deep-water wavelength. A warning is shown when either calibration parameter is outside its published range.'},
 'reef-balls':{title:'Wave Transmission over Reef Balls',fields:[['H','Wave Height','m',1.5],['T','Wave Period','s',9.8],['depth','Submergence Depth','m',.5],['width','Peak-to-Peak Array Width','m',15]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.000001})),calculate:v=>({...reefBallTransmission(v.H,deepWaterWavelength(v.T),v.depth,v.width),wavelength:deepWaterWavelength(v.T)}),outputs:[{key:'coefficient',label:'Transmission Coefficient',digits:2},{key:'reduction',label:'Wave Reduction',unit:'%',digits:0},{key:'wavelength',label:'Calculated Deep-Water Wavelength',unit:'m',digits:2}],background:'The transmission coefficient is calculated from relative submergence and dimensionless array width. The incident deep-water wavelength is calculated from wave period, with interpolation through the transition range.'},
 'vertical-wall-scour':{title:'Local Scour at a Vertical Wall Toe',validation:'Needs source review',fields:[['H','Wave Height','m',2],['T','Wave Period','s',8],['h','Water Depth','m',5],['d','Sediment Grain Size','m',.0003],['D','Wall Toe Offset','m',1]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:0})),calculate:v=>verticalWallToeScour(v.H,v.T,v.h,v.d,v.D),outputs:[{key:'wavelength',label:'Deep-Water Wavelength',unit:'m',digits:2},{key:'orbitalVelocity',label:'Bed Orbital Velocity',unit:'m/s',digits:3},{key:'mobilityNumber',label:'Sediment Mobility Number',digits:3},{key:'relativeDepth',label:'Wave Height / Depth',digits:3},{key:'equilibriumScour',label:'Provisional Equilibrium Scour',unit:'m',digits:3}],background:'This is a provisional screening tool for sediment mobility and toe scour at a vertical structure. It is not a design scour prediction until the exact Fredsøe/Sumer equation, coefficient, toe datum and applicability range are benchmarked.'},
 'toe-armour':{title:'Toe Armour Stability',validation:'Needs source review',fields:[['H','Design Wave Height','m',2],['rhoS','Rock Density','kg/m³',2700],['rhoW','Water Density','kg/m³',1025],['Dn','Toe Nominal Rock Size','m',.5],['depth','Water Depth at Toe','m',4],['freeboard','Toe Crest Freeboard','m',1]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.0001})),calculate:v=>toeArmourStability(v.H,v.rhoS,v.rhoW,v.Dn,v.depth,v.freeboard),outputs:[{key:'stabilityNumber',label:'Hudson Stability Number',digits:3},{key:'toeStability',label:'Indicative Toe Stability Number',digits:3},{key:'toeDamage',label:'Provisional Damage Indicator',digits:3},{key:'relativeFreeboard',label:'Freeboard / Depth',digits:3}],background:'This provisional Rock Manual screening uses a Hudson-style stability number, $N_s=H_s/(\\Delta D_{n50})$. It is not a substitute for a source-specific toe damage and crest-height formula until calibrated against a worked toe-armour example.'},
 'armour-layers':{title:'Armour, Underlayer and Filters',validation:'Needs source review',fields:[['Dn','Armour Dn50','m',1],['rhoS','Armour Density','kg/m³',2700],['rhoW','Water Density','kg/m³',1025],['P','Notional Permeability','',.4],['thickness','Specified Layer Thickness','m',0]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:0})),calculate:v=>armourLayerChecks(v.Dn,v.rhoS,v.rhoW,v.P,v.thickness),outputs:[{key:'underlayerSize',label:'Indicative Underlayer Dn50',unit:'m',digits:3},{key:'filterD15Max',label:'Filter D15 Maximum',unit:'m',digits:4},{key:'filterD15Min',label:'Filter D15 Minimum',unit:'m',digits:4},{key:'layerThickness',label:'Layer Thickness',unit:'m',digits:3},{key:'relativeDensity',label:'Relative Density Difference',digits:3},{key:'permeability',label:'Notional Permeability',digits:2}],background:'This screening proposes a coarse underlayer at Dn50/2, a 2-Dn50 two-layer thickness and simple granular-filter bounds. The layer grading convention and retention/permeability criteria require confirmation before use for design.'},
 'depth-breaking':{title:'Depth-Limited Breaking and Beach State',validation:'Needs source review',fields:[['H','Wave Height','m',1],['depth','Water Depth','m',1.5],['T','Wave Period','s',8],['slope','Beach Slope','',.05],['ws','Sediment Fall Velocity','m/s',.03]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.000001})),calculate:v=>depthLimitedBreaking(v.H,v.depth,v.T,v.slope,v.ws),outputs:[{key:'Hbreaking',label:'Breaking-Limit Height',unit:'m',digits:3},{key:'gammaBreaking',label:'Breaking Ratio Gamma',digits:3},{key:'limitingRatio',label:'H / Hbreaking',digits:3},{key:'dimensionlessFall',label:'Dimensionless Fall Velocity',digits:3},{key:'iribarren',label:'Iribarren Number',digits:3},{key:'beachState',label:'Indicative Beach State'}],background:'Uses the common depth-limited breaker ratio $H_b/ h=0.78$ and dimensionless fall velocity $\\Omega=H/(w_sT)$ for broad beach-state classification. Confirm the adopted height/period convention and breaker-index applicability before design use.'},
 'rubble-reflection':{title:'Rubble-Mound Reflection Screening',validation:'Provisional',fields:[['H','Incident Wave Height','m',2],['T','Wave Period','s',8],['depth','Water Depth','m',5],['width','Crest Width','m',8],['freeboard','Structure Freeboard','m',1],['porosity','Rock Porosity','',.4]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.000001})),calculate:v=>rubbleReflection(v.H,v.T,v.depth,v.width,v.freeboard,v.porosity),outputs:[{key:'wavelength',label:'Deep-Water Wavelength',unit:'m',digits:2},{key:'relativeWidth',label:'Relative Crest Width',digits:3},{key:'emergence',label:'Emergence Index',digits:3},{key:'reflectionCoefficient',label:'Provisional Reflection Coefficient',digits:3},{key:'transmissionEstimate',label:'Screening Transmission Estimate',digits:3}],background:'Provisional low-crested/emerged rubble reflection screening only. It combines crest emergence and relative crest width and has not been calibrated against the requested published worked example. Use established Seelig/Ahrens or local physical-model results for design.'},
 'longshore-transport':{title:'CERC Longshore Sediment Transport',validation:'Needs source review',fields:[['H','Breaking Significant Wave Height','m',2],['T','Breaking Wave Period','s',8],['angle','Breaker Angle','deg',10],['slope','Breaker Ratio H/h','',.78],['rhoS','Sediment Density','kg/m³',2650],['rhoW','Water Density','kg/m³',1025],['porosity','Porosity','',.4]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.000001})),calculate:v=>cercLongshoreTransport(v.H,v.T,v.angle,v.slope,v.rhoS,v.rhoW,v.porosity),outputs:[{key:'transportVolume',label:'Transport Rate',unit:'m³/s',digits:5},{key:'transportAnnual',label:'Annual Transport',unit:'m³/year',digits:0},{key:'direction',label:'Sign Convention'}],background:'Screening CERC-style longshore transport using $Q=K\\sqrt g H_b^{5/2}\\sin(2\\alpha_b)/(16\\sqrt{\\Delta}(1-n))$. K is 0.77 and porosity is 0.4 by default. This estimate is not an annual transport prediction where data, drift reversals or bypassing are variable.'},
 'pile-loading':{title:'Regular-Wave Loading on a Slender Pile',validation:'Needs source review',fields:[['H','Wave Height','m',2],['T','Wave Period','s',8],['depth','Water Depth','m',10],['diameter','Pile Diameter','m',1],['Cd','Drag Coefficient','',1.2],['Cm','Inertia Coefficient','',1.8],['rho','Water Density','kg/m³',1025]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.000001})),calculate:v=>pileMorison(v.H,v.T,v.depth,v.diameter,v.Cd,v.Cm,v.rho),outputs:[{key:'wavelength',label:'Deep-Water Wavelength',unit:'m',digits:2},{key:'orbitalVelocity',label:'Maximum Horizontal Orbital Velocity',unit:'m/s',digits:3},{key:'acceleration',label:'Maximum Horizontal Acceleration',unit:'m/s²',digits:3},{key:'dragPerMetre',label:'Drag Force',unit:'N/m',digits:1},{key:'inertiaPerMetre',label:'Inertia Force',unit:'N/m',digits:1},{key:'maxForcePerMetre',label:'Screening Peak Force',unit:'N/m',digits:1}],background:'Morison-equation screening for a slender circular pile using linear-wave local kinematics. Drag and inertia force per metre are reported separately and added for a conservative screening peak. This is not a complete force profile or structural design method.'},
 'pipeline-stability':{title:'Subsea Pipeline Stability Screening',validation:'Needs source review',fields:[['diameter','Pipeline Diameter','m',.5],['depth','Water Depth','m',20],['H','Wave Height','m',3],['T','Wave Period','s',10],['rhoP','Pipeline Density','kg/m³',2000],['rhoW','Water Density','kg/m³',1025],['rhoS','Seabed Density','kg/m³',2650],['friction','Friction Coefficient','',.6]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.000001})),calculate:v=>pipelineStability(v.diameter,v.depth,v.H,v.T,v.rhoP,v.rhoW,v.rhoS,v.friction),outputs:[{key:'orbitalVelocity',label:'Bed Orbital Velocity',unit:'m/s',digits:3},{key:'submergedWeightPerLength',label:'Submerged Weight',unit:'N/m',digits:1},{key:'hydrodynamicLateral',label:'Lateral Hydrodynamic Force',unit:'N/m',digits:1},{key:'frictionResistance',label:'Friction Resistance',unit:'N/m',digits:1},{key:'stabilityRatio',label:'Resistance / Load',digits:3},{key:'stable',label:'Indicative Static Stability'}],background:'Simple submerged-weight and friction screening with a linear-wave bed orbital velocity. The lateral coefficient and seabed contact assumptions are simplified. Use a project-specific pipe-stability method (DNV or equivalent) for installation and operation.'},
 'settling-time':{title:'Settling Time Through a Water Depth',validation:'Well established',fields:[['depth','Water Depth','m',20],['d','Particle Diameter','m',.0003],['rhoS','Particle Density','kg/m³',2650],['rhoW','Water Density','kg/m³',1025]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.000001})),calculate:v=>settlingTime(v.depth,v.d,v.rhoS,v.rhoW),outputs:[{key:'fallVelocity',label:'Ferguson and Church Fall Velocity',unit:'m/s',digits:4},{key:'time',label:'Settling Time',unit:'s',digits:1}],background:'Settling time is depth divided by the Ferguson and Church settling velocity. It assumes still water, a constant representative particle fall velocity and no advection or resuspension.'},
 'eurotop-composite':{title:'EurOtop Composite Vertical Walls',validation:'Provisional',fields:[['H','Toe Significant Wave Height','m',2],['T','Wave Period','s',9],['h','Depth at Toe','m',8],['d','Depth Above Toe Mound','m',2],['Rc','Crest Freeboard','m',3],['rough','Structure Roughness Factor','',1],['waveAngle','Wave Angle','deg',0]].map(([key,label,unit,value])=>({key:key as string,label:label as string,unit:unit as string,value:value as number,min:.000001})),calculate:v=>compositeVerticalOvertopping(v.H,v.T,v.h,v.d,v.Rc,v.rough,v.waveAngle),outputs:[{key:'wavelength',label:'Deep-Water Wavelength',unit:'m',digits:2},{key:'hToe',label:'Depth at Toe',unit:'m',digits:2},{key:'depthAboveToe',label:'Depth Above Mound d',unit:'m',digits:2},{key:'dimensionlessToeDepth',label:'d / L0',digits:4},{key:'overtoppingRate',label:'Provisional Mean Overtopping',unit:'l/m/s',digits:4},{key:'applicability',label:'Applicability'}],background:'Candidate composite-wall screening. EurOtop Chapter 7 requires the toe depth and depth above the mound to be distinguished, with geometry-specific equations and regime changes. The present coefficient is provisional and must be replaced after independent worked-example benchmarks.'}
}
const fullBackgrounds: Partial<Record<RemainingId,string>> = {
  'wave-setup': `Wave setup and runup on a planar beach are calculated using Stockdon et al. (2006). The deep-water wavelength is

$L_0=\\frac{gT^2}{2\\pi}$

and the Iribarren number is

$\\xi_0=\\frac{\\beta_f}{\\sqrt{H_0/L_0}}$

where $H_0$ is deep-water wave height, $T$ is wave period and $\\beta_f$ is beach-face slope. For dissipative conditions ($\\xi_0<0.3$):

$\\eta=0.016\\sqrt{H_0L_0}, \\qquad R_{2\\%}=0.043\\sqrt{H_0L_0}$

For $\\xi_0\\ge0.3$:

$\\eta=0.35\\beta_f\\sqrt{H_0L_0}$

$R_{2\\%}=1.1\\left[0.35\\beta_f\\sqrt{H_0L_0}+\\frac{\\sqrt{H_0L_0(0.563\\beta_f^2+0.004)}}{2}\\right]$

Breaker type is classified as spilling for $\\xi_0<0.5$, plunging for $0.5\\le\\xi_0<3.3$, and surging or collapsing above 3.3.

Reference: Stockdon, H. F., Holman, R. A., Howd, P. A., & Sallenger, A. H. (2006). Empirical parameterization of setup, swash, and runup. Coastal Engineering, 53(7), 573–588.`,
  'fringe-setup': `Wave and wind setup on a fringing reef follow the empirical relationships presented by Sánchez et al. (2007). Wave setup is

$\\eta_{wave}=\\max\\left[-0.18h+0.48\\log_{10}(H_s^2T_p)-5.53\\frac{H_s}{T_p^2},0\\right]$

where $h$ is depth over the reef, $H_s$ is significant wave height and $T_p$ is peak period.

Wind setup is

$\\eta_{wind}=\\frac{BC_DU_{10}^2}{K(h+\\eta_{wave})}$

where $B$ is reef width, $K=100000/3$, and the wind drag coefficient varies linearly from $C_D=0.00063$ at zero wind to $0.00723$ at 100 m/s:

$C_D=0.00063+(0.00723-0.00063)\\frac{U_{10}}{100}$

These relationships are empirical and should be applied cautiously outside the calibration conditions.

References: Sánchez, A., Smith, J. M., Demirbilek, Z., & Boc, S. (2007). Combined Wind and Waves over a Fringing Reef. Gourlay, M. R. (1996). Wave set-up on coral reefs. 2. Set-up on reefs with various profiles. Seelig, W. N. (1983). Laboratory Study of Reef-Lagoon System Hydraulics.`,
  'fall-velocity': `Fall velocity for non-cohesive sediment is calculated with two methods. Ferguson and Church (2004) define

$w=\\frac{Rg d^2}{C_1\\nu+\\sqrt{0.75C_2Rg d^3}}$

where $R=(\\rho_s-\\rho)/\\rho$, $C_1=18$, $C_2=1$, $d$ is particle diameter and $\\nu=1.36\\times10^{-6}\\,m^2/s$.

Soulsby (1997) defines dimensionless grain size as

$D_*=\\left[\\frac{g(s-1)}{\\nu^2}\\right]^{1/3}d, \\qquad s=\\frac{\\rho_s}{\\rho}$

and fall velocity as

$w=\\frac{\\nu}{d}\\left(\\sqrt{10.36^2+1.049D_*^3}-10.36\\right)$

The sediment is assumed to be non-cohesive and the fluid properties are represented by the entered density and fixed kinematic viscosity.

References: Ferguson, R. I., & Church, M. (2004). A simple universal equation for grain settling velocity. Journal of Sedimentary Research, 74(6), 933–937. Soulsby, R. L. (1997). Dynamics of Marine Sands. Thomas Telford.`,
  'bed-shear': `Combined wave-current bed shear stress uses the simple DATA13 method of Soulsby (1997). Rough turbulent flow is assumed, which is appropriate for most practical marine settings.

Current-only shear stress is

$\\tau_c=\\rho C_D\\bar U^2, \\qquad C_D=\\left[\\frac{0.40}{1+\\ln(z_0/h)}\\right]^2$

Wave-only shear stress is

$\\tau_w=\\frac12\\rho f_wU_w^2, \\qquad f_w=1.39\\left(\\frac{A}{z_0}\\right)^{-0.52}$

where $U_w=\\pi H/[T\\sinh(kh)]$ and $A=U_wT/(2\\pi)$ is semi-orbital excursion.

The cycle-mean combined stress is

$\\tau_m=\\tau_c\\left[1+1.2\\left(\\frac{\\tau_w}{\\tau_c+\\tau_w}\\right)^{3.2}\\right]$

and maximum combined stress is

$\\tau_{max}=\\left[(\\tau_m+\\tau_w\\cos\\phi)^2+(\\tau_w\\sin\\phi)^2\\right]^{1/2}$

The wave-current angle is folded into 0–90 degrees because wave orbital motion reverses. $\\tau_m$ governs current friction and diffusion into the outer flow; $\\tau_{max}$ is used for threshold of motion and entrainment. Typical $z_0$ values from Soulsby range from about 0.00005 m for silt/sand to 0.006 m for rippled sand.

Reference: Soulsby, R. L. (1997). Dynamics of Marine Sands. Thomas Telford.`,
  'critical-current': `The critical threshold for depth-averaged current speed over a horizontal, unrippled bed follows Soulsby (1997):

$\\bar U_{cr}=7\\left(\\frac{h}{d_{50}}\\right)^{1/7}\\left[g(s-1)d_{50}f(D_*)\\right]^{1/2}$

where $s=\\rho_s/\\rho$ and

$D_*=\\left[\\frac{g(s-1)}{\\nu^2}\\right]^{1/3}d_{50}$

$f(D_*)=\\frac{0.30}{1+1.2D_*}+0.055[1-\\exp(-0.02D_*)]$

The relationship is valid for $D_*>0.1$.

Reference: Soulsby, R. L. (1997). Dynamics of Marine Sands. Thomas Telford.`,
  'critical-shear': `Critical bed shear stress for non-cohesive sediment is calculated from the Soulsby (1997) approximation to the Shields curve.

$D_*=\\left[\\frac{g(s-1)}{\\nu^2}\\right]^{1/3}d$

$\\theta_{cr}=\\frac{0.30}{1+1.2D_*}+0.055[1-\\exp(-0.020D_*)]$

$\\tau_{cr}=\\theta_{cr}g(\\rho_s-\\rho)d$

Here $d$ is grain diameter, $s=\\rho_s/\\rho$, and $\\nu=1.36\\times10^{-6}\\,m^2/s$.

Reference: Soulsby, R. L. (1997). Dynamics of Marine Sands. Thomas Telford.`,
  'critical-orbital': `Critical bed orbital velocity for non-cohesive sediment follows Komar and Miller (1975). For $d<0.5$ mm:

$U_{w,cr}=[0.118g(s-1)]^{2/3}d^{1/3}T^{1/3}$

For $d\\ge0.5$ mm:

$U_{w,cr}=[1.09g(s-1)]^{4/7}d^{3/7}T^{1/7}$

where $s=\\rho_s/\\rho$, $d$ is grain diameter and $T$ is wave period.

Reference: Komar, P. D., & Miller, M. C. (1975). Sediment threshold under oscillatory waves. In Coastal Engineering 1974, 756-775.`,
  'beach-slope': `Beach-face slope is estimated from median grain size using the empirical relationship

$\\beta=-0.178(d_{50,mm}-0.125)^{-0.187}+0.294$

where $d_{50,mm}$ is median grain size in millimetres. The relationship should not be extrapolated below 0.125 mm, where the fractional power becomes undefined in real arithmetic. It is an empirical estimate rather than a substitute for a surveyed beach profile.

Reference: Bujan, N., Cox, R., & Masselink, G. (2019). From fine sand to boulders: Examining the relationship between beach-face slope and sediment size. *Marine Geology*, 417, 106012.`,
  'sediment-density': `Dry bulk density is estimated from the percentages of sand, silt and clay:

$\\rho_{dry}=1550p_{sand}+1120p_{silt}+415p_{clay}$

where each fraction $p$ is expressed from 0 to 1. The three percentages should sum to 100.

Wet bulk density is

$\\rho_{bulk}=\\rho_w+\\frac{\\rho_s-\\rho_w}{\\rho_s}\\rho_{dry}$

and porosity is

$n=\\frac{\\rho_s-\\rho_{dry}}{\\rho_s}$

where $\\rho_w$ is water density and $\\rho_s$ is the specific density of sediment particles.

References: Van Rijn, L. C. (1993). Principles of Sediment Transport in Rivers, Estuaries and Coastal Seas. Lara, J. M., & Pemberton, E. L. (1963). Initial unit weight of deposited sediments.`,
  'wind-setup': `Wind setup in an enclosed water body follows Saville (1952). The total difference in water level between the windward and leeward ends is represented as

$S=k\\frac{U_{10}^{2}F}{gh}\\cos\\theta$

where $U_{10}$ is wind speed, $h$ is average water depth, $F$ is fetch, $g=9.81\\,m/s^2$, and $k=3.5\\times10^{-6}$. This calculator assumes wind aligned with the fetch, so $\\cos\\theta=1$.

Saville distinguishes total setup $S$ from the rise at the leeward shore. For a rectangular basin with approximately vertical sides, conservation of water gives a leeward rise of about half the total difference:

$\\eta_{lee}\\approx\\frac{S}{2}=\\frac{1}{2}k\\frac{U_{10}^{2}F}{gh}$

That leeward rise is the value reported here. The method assumes approximately steady wind, setup small compared with depth, and representative average depth and wind over the fetch.

Reference: Saville, T. Jr. (1952), *Wind Set-up and Waves in Shallow Water*, Technical Memorandum No. 27, Beach Erosion Board, US Army Corps of Engineers.`,
  'rock-sizing': `Rock sizing follows Van der Meer (1988) for two-layer armoured, non-overtopped slopes. Deep-water wavelength, steepness and surf similarity are

$L_0=\\frac{gT^2}{2\\pi}, \\qquad s_m=\\frac{H_s}{L_0}, \\qquad \\xi_m=s_m^{-1/2}\\tan\\alpha$

The transition value is

$\\xi_{mc}=\\left[\\frac{C_{pl}}{C_s}P^{0.31}\\sqrt{\\tan\\alpha}\\right]^{1/(P+0.5)}$

with $C_{pl}=8.4$, $C_s=1.3$ for spectral period $T_{m-1}$, or 8.7 and 1.4 for mean period $T_m$. The entered storm duration $D$ (hours) is converted to the number of waves used by the stability relationship:

$N_z=\\frac{3600D}{T}$

Plunging and surging stability numbers incorporate permeability $P$, damage $S_d$, number of waves $N_z$, depth limitation, obliquity and safety factors. Nominal diameter is

$D_{n50}=\\frac{H_s}{\\Delta N_s}, \\qquad \\Delta=\\frac{\\rho_s}{\\rho_w}-1$

The calculator selects the plunging or surging expression using $\\xi_m$, $\\xi_{mc}$ and slope limits.

References: Van der Meer, J. W. (1988). Rock slopes and gravel beaches under wave attack. Delft Hydraulics Communication No. 396. CIRIA, CUR, CETMEF (2007). The Rock Manual: The Use of Rock in Hydraulic Engineering, 2nd edition, C683.`,
  'overtopping': `Runup and overtopping follow EurOtop relationships for sea dikes and revetments. Surf similarity is

$\\xi_m=s_m^{-1/2}\\tan\\alpha, \\qquad s_m=H_s/L_0$

For $\\xi_m<1.7$, 2% runup is

$R_{2\\%}=1.65\\gamma_s\\gamma_r\\gamma_b\\gamma_\\beta\\xi_mH_s$

and for larger $\\xi_m$:

$R_{2\\%}=\\gamma_s\\gamma_r(4-1.5/\\sqrt{\\xi_m})H_s$

The wave-angle factor is $\\gamma_\\beta=0.5+0.5\\cos^2\\beta$. Mean overtopping discharge uses the relevant breaking, non-breaking or steep-slope exponential EurOtop expression and is returned in litres per metre per second. Percentage overtopping is

$P_{ov}=100\\exp[-3.91R_c^2/R_{2\\%}^2]$

Reference: EurOtop (2018). Manual on wave overtopping of sea defences and related structures.`,
  'submerged-breakwater': `Wave transmission over a submerged rubble-mound breakwater uses the deep-water wavelength calculated from wave period:

$L_0=\\frac{gT^2}{2\\pi}$

The transmission coefficient is

$K_t=1-\\left[\\exp\\left(-0.65\\frac{d_s}{H}-1.09\\frac{H}{B}\\right)+0.047\\frac{Bd_s}{L_0d_{50}}-0.067\\frac{d_sH}{Bd_{50}}\\right]$

where $H$ and $T$ are incident wave height and period, $d_s$ is submergence depth, $B$ is crest width and $d_{50}$ is median core-rock size. Wave reduction is $(1-K_t)\\times100\\%$. A local wavelength would require total water depth at the structure; crest submergence is not the same quantity.

The empirical calibration ranges used by the original application are

$0\\le Bd_s/(L_0d_{50})\\le7.08$

and

$0\\le d_sH/(Bd_{50})\\le2.14$.

Results outside these ranges are flagged and should not be relied upon without further validation.

Reference: Seabrook, S. R., & Hall, K. R. (1999). Wave transmission at submerged rubblemound breakwaters. In Coastal Engineering 1998, 2000-2013.`,
  'reef-balls': `Wave transmission over a Reef Ball array is expressed using relative submergence

$R^*=R_c/H$

and dimensionless effective array width. The incident deep-water wavelength is calculated from period:

$L_0=\\frac{gT^2}{2\\pi},\\qquad b^*=0.6B/\\sqrt{HL_0}$.

For $R^*\\le0.4$:

$K_t=[-0.249\\min(4,b^*)+0.9474]^2$

For $R^*\\ge0.7$:

$K_t=\\frac{1}{1+0.3(R^*)^{-1.5}b^*}$

The calculator linearly blends the two expressions for $0.4<R^*<0.7$. Percentage wave reduction is $(1-K_t)\\times100\\%$. The relationship is empirical and should be used within the geometric and wave conditions represented by its source data.

Reference: Buccino, M., Del Vita, I., & Calabrese, M. (2014). Engineering modeling of wave transmission of Reef Balls. *Journal of Waterway, Port, Coastal, and Ocean Engineering*, 140(4), 04014010. The equations were validated against more than 300 physical-model observations from two laboratories.`,
  'vertical-wall-scour': `Wave action at a vertical seawall repeatedly accelerates and reverses water at the toe. Where orbital velocities mobilise bed sediment, sediment transport can leave the toe and reduce the bed level. Scour is strongest near flow separation, discontinuities and structures that interrupt the bed.

The calculator uses linear-wave orbital velocity

$U_m=\\frac{\\pi H}{T\\sinh(kh)}$

and a sediment-mobility diagnostic

$\\theta_m=\\frac{U_m^2}{g(s-1)d_{50}}$

The provisional equilibrium scour estimate is

$S/D=\\min(0.6(H/h)^{0.7}\\sqrt{\\theta_m},2.0)$

Here $D$ is an entered toe offset or local reference length, not a measured wall dimension. The value is a screening index only. The coefficient, exponent and sediment weighting have not been benchmarked against a published vertical-wall scour case. Datum, toe geometry and local bathymetry must be stated separately.

Review these quantities: wave reflection at the wall, non-breaking or breaking conditions, bed grain size, toe protrusion and the wall-foundation depth. Time-dependent scour, pore pressure and foundation exposure are not represented.

Indicative sources for the next validation step include Sumer and Fredsøe, *The Mechanics of Scour in the Marine Environment* (2002), and the relevant USACE Coastal Engineering Manual scour guidance.`,
  'toe-armour': `Toe-armour rock protects the lower edge of a rubble-mound or revetment where wave forces concentrate. The toe is usually submerged, and damage can initiate when blocks roll, separate or are drawn seaward. Stability depends on wave height and period, water depth, toe position, stone density and stone size.

The calculator reports the Hudson-type stability number

$N_s=\\frac{H_s}{(\\rho_s/\\rho_w-1)D_{n50}}$

It also presents a provisional freeboard/depth adjustment for damage screening. $D_{n50}$ is the nominal equivalent cube size, not the mean or sieve diameter.

The Rock Manual uses source-specific stability coefficients for toe-structure geometry, water depth and damage level. The coefficients are not interchangeable with the main-slope Van der Meer equations. A reliable toe calculation should identify toe width and depth, stone grading, placement density, incident spectral period and whether $H_s$ acts at the toe.

Reference: CIRIA, CUR, CETMEF (2007), *The Rock Manual: The Use of Rock in Hydraulic Engineering*, C683.`,
  'armour-layers': `A conventional rubble-mound section separates armour, underlayer and filter layers. The armour provides impact resistance, the underlayer reduces void size and supports the armour, and the granular filter limits material migration while allowing drainage.

This page gives simple screening quantities:

$D_{n50,\mathrm{under}}=D_{n50,\mathrm{armour}}/2$

$t_{2L}=2D_{n50,\mathrm{armour}}$

for the default case. It also gives illustrative retention bounds of $D_{15,\mathrm{filter}}=D_{n50,\mathrm{under}}/5$ to $5D_{n50,\mathrm{under}}$. These are not a complete granular-filter specification.

Design grading should instead check each layer against the project rock quarry output, the selected grading convention, void ratio and the relevant retention, permeability and segregation rules. Confirm whether $D_n$, $D_{50}$ and $W_{50}$ refer to equivalent cube size, sieve size or mass-derived size.

The notional permeability $P$ is retained as an input because it affects the separate Van der Meer armour calculation. It is not itself a filter permeability.

Reference: CIRIA, CUR, CETMEF (2007), *The Rock Manual: The Use of Rock in Hydraulic Engineering*, C683.`,
  'depth-breaking': `As waves propagate into shallow water, orbital motion becomes depth-controlled, crests steepen and the limiting height is commonly expressed by

$H_b=\\gamma_bh$

with $\gamma_b$ often taken near 0.78 for a locally depth-limited breaker. The page also returns the dimensionless fall velocity

$\\Omega=\\frac{H}{w_sT}$

and an indicative beach state: reflective for $\Omega<1$, intermediate for $1\\le\Omega<6$, and dissipative for $\Omega\ge6$. These thresholds are broad classifications, not universal boundaries.

The Iribarren number uses

$\\xi=\\frac{m}{\\sqrt{H/L_0}}$

where $m$ is beach-face slope. It helps distinguish reflectivity and surf regime.

Use a consistent wave statistic. The default $\gamma_b=0.78$ is associated with limiting height-to-depth ratios, while individual or significant height definitions may require a different coefficient. Bathymetric slope, wave setup and wave period also change the local breaker position.

Reference: USACE Coastal Engineering Manual, Chapter II-4; Gourlay (1968); Wright and Short (1984).`,
  'rubble-reflection': `Reflected waves occur where incident wave energy is not transmitted or dissipated. For an emerged or low-crested rubble structure, reflection generally increases with crest relative width and relative freeboard, and generally decreases with porosity and dissipation.

The page uses an intentionally simple screening expression:

$C_r=\\min[0.95,\\;0.11R^*+0.55(B/L_0)(1-n)]$

where $R^*=(h+c)/H$, $B$ is crest width, $n$ is porosity and $L_0=gT^2/(2\\pi)$. The associated transmission estimate is $\sqrt{1-C_r^2}$.

This expression is not an adopted publication equation. It must not be used for overtopping, design reflection or structural analysis. Published Seelig/Ahrens methods and structure-specific calibration should be selected instead after checking incident height, period, slope, crest width, permeability and calibration range.

Real reflection coefficients may exceed or fall below this idealised estimate because of wave breaking, phase cancellation and interference with the seabed and structure.

Reference for future validation: Seelig and Ahrens; Ahrens and Seelig rubble-mound reflection studies; EurOtop structure-reflection guidance.`,
  'longshore-transport': `Breaking waves approaching the shoreline at an angle create a cross-shore mean water-surface gradient and a current along the beach. Longshore sediment transport combines bed load and suspended load and depends strongly on breaker height, breaker angle and sediment properties.

A common CERC-type screening expression is

$Q=K\\frac{\\sqrt gH_b^{5/2}\\sin(2\\alpha_b)}{16\\sqrt{(\\rho_s/\\rho_w-1)}(1-n)}$

where $K=0.77$ is a bulk coefficient, $\alpha_b$ is breaker angle and $n$ is porosity. The result is converted into an annual volume by multiplying by seconds in a year.

The page reports positive or negative drift according to the entered sign of the breaker angle. The sign convention must be set consistently for the site. A positive angle in this calculator means positive or right/northwards only if the user defines that same geographic convention.

The CERC expression represents an idealised potential transport rate and omits beach grain size, longshore gradients, inlet bypassing, reversals and storms. It may double-count or miss seasonal drift if applied directly to an annual estimate.

Reference: USACE Coastal Engineering Manual, Chapter III-2; CERC Shore Protection Manual (1984).`,
  'pile-loading': `A slender vertical pile experiences water-particle motion as waves pass. If the ratio $D/L$ is small enough, the Morison equation separates the loading into drag and inertia components:

$F_D=\\frac12\\rho C_DD U_m|U_m|$

$F_I=\\rho C_M\\frac{\\pi D^2}{4}\\dot U_m$

where $U_m$ is horizontal orbital velocity and $\dot U_m$ is horizontal acceleration. The page obtains orbital velocity from linear wave theory at the entered water depth:

$U_m=\\frac{\pi H}{T\\sinh(kh)},\\qquad \dot U_m=\\frac{2\pi}{T}U_m$

Drag and inertia are shown separately. The page adds their peak magnitudes for a conservative screening value, although true maxima can occur at different phases and drag should retain the sign of velocity.

This is not a full pile design. It excludes wave-current interaction, wake shielding, pile groups, splash-zone marine growth, slamming, structural dynamics and the vertical variation of phase. It is most appropriate for slender piles in a locally uniform flow field.

References: Morison, O'Brien, Johnson and Schaaf (1950); USACE Coastal Engineering Manual.`,
  'pipeline-stability': `Subsea pipelines on the seabed can slide when hydrodynamic load exceeds the submerged weight and seabed friction. This page provides a static-screening calculation at a representative bed location.

The submerged pipeline weight per metre is

$W'=\\left(\\rho_p-\\rho_w\\right)g\\frac{\pi D^2}{4}$

and the friction resistance is

$R'=\\mu W'$

The lateral hydrodynamic force uses

$F_L=\\frac12\\rho_wC_LDU_m^2$

with a fixed screening coefficient of 1.1. The bed orbital velocity $U_m$ is calculated using linear wave theory.

The reported resistance/load ratio is $R'/F_L$. A value greater than one is only an indicative static check. It does not resolve lift, ballast, trenching, spanning, pipe-soil interaction, scour or cyclic movement.

Use a project pipeline code and soil/geotechnical model for installation and operation. The page is intended to identify whether a load or resistance input is clearly dominant.

Reference: DNV-RP-F109 *On-Bottom Stability Design of Submarine Pipelines* and relevant USACE or DNV hydrodynamic guidance.`,
  'settling-time': `Sediment settling is controlled by the balance between gravity and fluid drag. The Ferguson and Church formulation is

$w=\\frac{Rg d^2}{C_1\\nu+\\sqrt{0.75C_2Rg d^3}}$

where $R=(\\rho_s-\\rho_w)/\\rho_w$, $d$ is grain diameter, $\nu$ is kinematic viscosity and $C_1=18$, $C_2=1$ for natural particles in this implementation.

The settling time is

$t=h/w$

for still water. The page assumes a constant representative fall velocity from the surface to the entered depth.

In moving water, the vertical trajectory is governed by currents, turbulence, stratification and resuspension. Particle size, shape, flocculation and aggregation can materially change settling. The result is therefore a simple conservative or comparative estimate.

References: Ferguson and Church (2004), *A Simple Universal Equation for Grain Settling Velocity*, Journal of Sedimentary Research; Soulsby (1997), *Dynamics of Marine Sands*.`,
  'eurotop-composite': `Composite vertical walls combine a vertical or steep front wall with a significant toe mound. Chapter 7 of EurOtop distinguishes the depth at the toe of the wall, $h$, from the depth above the toe mound, $d$. The quantities describe different parts of the structure and must not be interchanged.

The page is based on a linear-wave wavelength

$L_0=\\frac{gT^2}{2\\pi}$

and reports dimensionless mound depth $d/L_0$. A screening overtopping expression is used provisionally:

$q^*=A\\gamma_r\\gamma_\beta\\sqrt{gH^3}\\exp[-BR_c/(H(d/L_0))]$

The present implementation uses simplified coefficients and a single branch. It does not reproduce the EurOtop composite-wall regime equations, including impulsive loading, mound submergedness or geometry factors.

Before design use, benchmark plain versus composite geometry, wall crest position, toe width and height, berm or foreshore, breaking conditions and relative water levels. Compare both non-breaking and breaking branches where applicable.

Reference: EurOtop (2018), *Manual on Wave Overtopping of Sea Defences and Related Structures*, Chapter 7.`
}
for (const [id, background] of Object.entries(fullBackgrounds)) configs[id as RemainingId].background = background
const backgroundImages: Partial<Record<RemainingId,{src:string;alt:string;caption:string}[]>> = {
  'vertical-wall-scour': [{ src: 'vertical-wall-scour.svg', alt: 'Vertical seawall toe and wave-induced scour geometry', caption: 'Screening geometry: incident wave, bed mobility and local toe scour.' }],
  'toe-armour': [{ src: 'toe-armour.svg', alt: 'Submerged toe armour beneath a rubble-mound structure', caption: 'Toe-armour and water-depth geometry used for stability screening.' }],
  'armour-layers': [{ src: 'armour-layers.svg', alt: 'Cross-section of armour underlayer and filter layers', caption: 'Illustrative rubble-mound layer sequence and grading checks.' }],
  'depth-breaking': [{ src: 'depth-breaking.svg', alt: 'Waves shoaling and breaking in shallow water', caption: 'Shoaling, limiting breaker height and beach-state screening.' }],
  'rubble-reflection': [{ src: 'rubble-reflection.svg', alt: 'Incident reflected and transmitted waves at a rubble mound', caption: 'Reflection and transmission concept for a low-crested or emerged mound.' }],
  'longshore-transport': [{ src: 'longshore-transport.svg', alt: 'Oblique breaking waves driving longshore sediment transport', caption: 'Breaker angle and longshore transport sign convention.' }],
  'pile-loading': [{ src: 'pile-loading.svg', alt: 'Slender pile with drag and inertia wave forces', caption: 'Morison-equation drag and inertia forces on a circular pile.' }],
  'pipeline-stability': [{ src: 'pipeline-stability.svg', alt: 'Subsea pipeline with hydrodynamic and friction forces', caption: 'Idealised seabed pipeline stability force balance.' }],
  'settling-time': [{ src: 'settling-time.svg', alt: 'Sediment particle settling through a water depth', caption: 'Settling distance and representative fall velocity.' }],
  'eurotop-composite': [{ src: '../eurotop/composite-wall.png', alt: 'Composite vertical wall with toe mound geometry', caption: 'EurOtop composite-wall variables: depth at toe h and depth above mound d.' }],
  'reef-balls': [{ src: 'reef-balls-schematic.png', alt: 'Reef Ball array geometry and wave transmission variables', caption: 'Reef Ball array schematic used by the transmission relationship.' }],
  'submerged-breakwater': [{ src: 'submerged-breakwater-schematic.png', alt: 'Submerged breakwater geometry and calculation variables', caption: 'Submerged breakwater geometry and variables.' }],
  'rock-sizing': [{ src: 'rock-sizing-damage-table.png', alt: 'Van der Meer damage parameter guidance table', caption: 'Damage parameter guidance used in the original Shiny background.' }],
  'overtopping': [
    { src: 'overtopping-schematic.png', alt: 'Revetment runup and overtopping geometry', caption: 'Runup and overtopping geometry.' },
    { src: 'wave-reduction-factors.png', alt: 'EurOtop wave reduction factor guidance', caption: 'Wave reduction factors from the original background.' },
    { src: 'eurotop-coefficients.png', alt: 'EurOtop coefficient guidance table', caption: 'EurOtop coefficient guidance used by the original calculator.' },
  ],
}
type ReferenceLink={label:string;url:string}
const referenceLinks:Partial<Record<RemainingId,ReferenceLink[]>>={
  'vertical-wall-scour':[
    {label:'Sumer and Fredsøe: Scour in the Marine Environment',url:'https://doi.org/10.1142/4942'},
    {label:'USACE Coastal Engineering Manual',url:'https://www.usace.army.mil/Missions/Civil-Works/Coastal/Coastal-Engineering-Manual/'},
  ],
  'toe-armour':[{label:'CIRIA Rock Manual (C683)',url:'https://kennisbank-waterbouw.nl/DesignCodes/rockmanual/introduction%20.pdf'}],
  'armour-layers':[{label:'CIRIA Rock Manual (C683)',url:'https://kennisbank-waterbouw.nl/DesignCodes/rockmanual/introduction%20.pdf'}],
  'depth-breaking':[
    {label:'USACE Coastal Engineering Manual',url:'https://www.usace.army.mil/Missions/Civil-Works/Coastal/Coastal-Engineering-Manual/'},
    {label:'Wright and Short (1984)',url:'https://doi.org/10.1016/0025-3227(84)90008-2'},
  ],
  'rubble-reflection':[{label:'EurOtop (2018) overtopping manual',url:'https://www.overtopping-manual.com/assets/downloads/EurOtop_II_2018_Final_version.pdf'}],
  'longshore-transport':[{label:'USACE Coastal Engineering Manual',url:'https://www.usace.army.mil/Missions/Civil-Works/Coastal/Coastal-Engineering-Manual/'}],
  'pile-loading':[
    {label:'Morison et al. (1950)',url:'https://doi.org/10.2118/950149-G'},
    {label:'USACE Coastal Engineering Manual',url:'https://www.usace.army.mil/Missions/Civil-Works/Coastal/Coastal-Engineering-Manual/'},
  ],
  'pipeline-stability':[{label:'DNV-RP-F109 pipeline stability',url:'https://www.dnv.com/energy/standards-guidelines/dnv-rp-f109-on-bottom-stability-design-of-submarine-pipelines/'}],
  'settling-time':[
    {label:'Ferguson and Church (2004)',url:'https://doi.org/10.1306/051204740933'},
    {label:'Soulsby (1997)',url:'https://doi.org/10.1680/doms.25844'},
  ],
  'eurotop-composite':[{label:'EurOtop (2018) Chapter 7',url:'https://www.overtopping-manual.com/assets/downloads/EurOtop_II_2018_Final_version.pdf'}],
  'wave-setup':[{label:'Stockdon et al. (2006)',url:'https://doi.org/10.1016/j.coastaleng.2005.12.005'}],
  'fringe-setup':[
    {label:'Sánchez et al. (2007) conference paper (PDF)',url:'https://waveworkshop.org/conferences/2007/Papers/WWS_Alejandro_Sanchez.pdf'},
    {label:'Gourlay (1996)',url:'https://doi.org/10.1016/0378-3839(96)00009-9'},
    {label:'Seelig (1983)',url:'https://doi.org/10.1061/(ASCE)0733-950X(1983)109:4(380)'},
  ],
  'fall-velocity':[
    {label:'Ferguson and Church (2004)',url:'https://doi.org/10.1306/051204740933'},
    {label:'Soulsby (1997)',url:'https://doi.org/10.1680/doms.25844'},
  ],
  'bed-shear':[{label:'Soulsby (1997)',url:'https://doi.org/10.1680/doms.25844'}],
  'critical-current':[{label:'Soulsby (1997)',url:'https://doi.org/10.1680/doms.25844'}],
  'critical-shear':[{label:'Soulsby (1997)',url:'https://doi.org/10.1680/doms.25844'}],
  'critical-orbital':[{label:'Komar and Miller (1975)',url:'https://doi.org/10.9753/icce.v14.44'}],
  'beach-slope':[{label:'Bujan et al. (2019)',url:'https://doi.org/10.1016/j.margeo.2019.106012'}],
  'sediment-density':[
    {label:'Van Rijn (1993)',url:'https://openlibrary.org/books/OL14897011M/Principles_of_sediment_transport_in_rivers_estuaries_and_coastal_seas'},
    {label:'Lara and Pemberton (1963) archive record',url:'https://archives.colostate.edu/repositories/2/archival_objects/78261'},
  ],
  'wind-setup':[{label:'Saville (1952), USACE Technical Memorandum No. 27',url:'https://usace.contentdm.oclc.org/digital/api/collection/p266001coll1/id/7551/download'}],
  'rock-sizing':[
    {label:'Van der Meer (1988)',url:'https://repository.tudelft.nl/record/uuid:67e5692c-0905-4ddd-8487-37fdda9af6b4'},
    {label:'The Rock Manual (2007)',url:'https://kennisbank-waterbouw.nl/DesignCodes/rockmanual/introduction%20.pdf'},
  ],
  'overtopping':[{label:'EurOtop (2018) manual (PDF)',url:'https://www.overtopping-manual.com/assets/downloads/EurOtop_II_2018_Final_version.pdf'}],
  'submerged-breakwater':[{label:'Seabrook and Hall (1999)',url:'https://doi.org/10.1061/9780784404119.150'}],
  'reef-balls':[{label:'Buccino et al. (2014)',url:'https://doi.org/10.1061/(ASCE)WW.1943-5460.0000237'}],
}
const config=configs[props.id];const stored=JSON.parse(localStorage.getItem(`marine-calculators:${props.id}:v1`)??'{}');const values=reactive<Record<string,number>>(Object.fromEntries(config.fields.map(f=>[f.key,stored[f.key]??f.value])));watch(values,v=>localStorage.setItem(`marine-calculators:${props.id}:v1`,JSON.stringify(v)),{deep:true});const result=computed(()=>config.calculate(values));const sweepKey=ref(config.fields[0].key);const outputKey=ref(config.outputs.find(o=>typeof result.value[o.key]==='number')?.key??config.outputs[0].key);const inputField=computed(()=>config.fields.find(f=>f.key===sweepKey.value)!);const outputField=computed(()=>config.outputs.find(o=>o.key===outputKey.value)!);const axisLabel=(label:string,unit?:string)=>unit?`${label} (${unit})`:label;const sweep=computed(()=>{const base=values[sweepKey.value];const field=inputField.value;const lo=Math.max(field.min??0,base*.25||.000001);const hi=Math.max(base*2,lo*2);return linspace(lo,hi,80).map(x=>({x,y:Number(config.calculate({...values,[sweepKey.value]:x})[outputKey.value])}))});const chartData=computed(()=>{const xUnit=inputField.value.unit?` ${inputField.value.unit}`:'';const yUnit=outputField.value.unit?` ${outputField.value.unit}`:'';return[{x:sweep.value.map(p=>p.x),y:sweep.value.map(p=>p.y),type:'scatter' as const,mode:'lines' as const,line:{color:'#0879bd',width:2},hovertemplate:`${inputField.value.label}: %{x:.4g}${xUnit}<br>${outputField.value.label}: %{y:.4g}${yUnit}<extra></extra>`},{x:[values[sweepKey.value]],y:[Number(result.value[outputKey.value])],type:'scatter' as const,mode:'markers' as const,marker:{color:'#111',size:9},hovertemplate:`Current case<br>${inputField.value.label}: %{x:.4g}${xUnit}<br>${outputField.value.label}: %{y:.4g}${yUnit}<extra></extra>`}]});function display(key:string,digits=3){const v=result.value[key];if(typeof v==='boolean')return v?'Yes':'No';if(typeof v==='string')return v;return Number.isFinite(v)?Number(v).toFixed(digits):'Not applicable'}
function fieldTip(f:Field){const key=f.key.toLowerCase();const label=f.label.toLowerCase();if(key==='h'||label.includes('wave height'))return 'Vertical distance from trough to crest for the wave condition used by this calculation.';if(key==='t'||label.includes('wave period'))return 'Time between successive wave crests. It controls wavelength and the duration of wave-induced motion.';if(label.includes('depth'))return 'Still-water depth at the location specified by this calculator.';if(label.includes('density'))return 'Mass per unit volume. Use values representative of the local material or water conditions.';if(label.includes('grain')||label.includes('diameter')||key==='d')return 'Representative sediment or armour size used by the empirical relationship.';if(label.includes('angle'))return 'Angle in degrees. Check the page background for the reference direction and applicable range.';if(label.includes('slope'))return 'Slope measure used by the governing relationship; check whether it is entered as an angle, tangent or ratio.';if(label.includes('wind speed'))return 'Wind speed used by the empirical method, normally referenced to 10 m above the water surface.';if(label.includes('fetch')||label.includes('width'))return 'Effective distance over which the process acts in the stated direction.';if(label.includes('duration'))return 'Length of time for which the stated forcing or storm condition persists.';if(label.includes('factor')||label.includes('parameter')||label.includes('permeability'))return 'Dimensionless empirical input. The background section explains its physical meaning and recommended values.';if(label.includes('percentage'))return 'Percentage by mass used to describe the sediment mixture; component percentages should total 100%.';return `Input used by the ${config.title} calculation. Units and applicability are described in the background section.`}
function outputTip(label:string){const text=label.toLowerCase();if(text.includes('coefficient')||text.includes('parameter')||text.includes('number')||text.includes('d*'))return 'Dimensionless intermediate or diagnostic quantity used to classify the result and select the governing relationship.';if(text.includes('velocity')||text.includes('speed'))return 'Calculated characteristic speed for the stated process and conditions.';if(text.includes('stress'))return 'Calculated force per unit bed area. Compare threshold and applied stresses consistently.';if(text.includes('runup'))return 'Vertical elevation reached by wave uprush above the still-water level for the stated exceedance probability.';if(text.includes('setup'))return 'Increase in mean water level produced by waves or wind relative to the still-water level.';if(text.includes('overtopping'))return 'Calculated water crossing the structure crest; note whether the result is a mean rate or percentage of waves.';if(text.includes('density')||text.includes('porosity'))return 'Calculated bulk material property based on the entered sediment composition and constituent densities.';if(text.includes('diameter')||text.includes('grain'))return 'Calculated or converted representative material size.';if(text.includes('transmission')||text.includes('reduction'))return 'Fraction or percentage of incident wave height remaining after interaction with the structure.';return `Calculated ${label.toLowerCase()}. See the background section for the governing equation and limitations.`}
const exporting=ref(false);const canExport=supportsRemainingWorkbook(props.id);async function downloadExcel(){exporting.value=true;try{await downloadRemainingWorkbook(props.id,{...values})}finally{exporting.value=false}}
onMounted(async()=>{await nextTick();const el=document.querySelector('.remaining-background') as HTMLElement|null;if(!el)return;renderMathInElement(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});for(const item of backgroundImages[props.id]??[]){const figure=document.createElement('figure');figure.className='background-figure';const image=document.createElement('img');image.src=`${import.meta.env.BASE_URL}images/background/${item.src}`;image.alt=item.alt;image.loading='lazy';const caption=document.createElement('figcaption');caption.textContent=item.caption;figure.append(image,caption);el.append(figure)}})
</script>
<template>
  <section class="calculator">
    <div class="calculator-heading"><h1>{{ config.title }}</h1><button v-if="canExport" class="excel-download" type="button" :disabled="exporting" @click="downloadExcel">{{ exporting ? 'Preparing Excel…' : 'Download Excel template' }}</button></div>
    <p v-if="config.validation" class="validation-status" :class="{ provisional: config.validation !== 'Well established' }"><strong>Validation status:</strong> {{ config.validation }}</p>
    <p v-if="id === 'eurotop-composite'" class="validation-status provisional"><strong>Not for design:</strong> This provisional formula is not the EurOtop composite-wall method and has not been benchmarked.</p>
    <div class="calculator-grid">
      <article class="panel input-panel">
        <div class="panel-title input-title"><h2>Input</h2></div>
        <label v-for="f in config.fields" :key="f.key">
          {{ f.label }} <span v-if="f.unit">({{ f.unit }})</span> <InfoTip :text="fieldTip(f)" :label="`About ${f.label}`" />
          <select v-if="f.key === 'periodType'" v-model.number="values[f.key]">
            <option :value="1">Spectral Wave Period (Tm-1)</option>
            <option :value="0">Mean Wave Period (Tm)</option>
          </select>
          <input v-else v-model.number="values[f.key]" type="number" :min="f.min ?? 0" :max="f.max" :step="f.step ?? 'any'" />
        </label>
      </article>
      <article class="panel output-panel">
        <div class="panel-title output-title"><h2>Output</h2></div>
        <dl class="results"><div v-for="o in config.outputs" :key="o.key"><dt>{{ o.label }} <InfoTip :text="outputTip(o.label)" :label="`About ${o.label}`" /></dt><dd>{{ display(o.key, o.digits) }}<template v-if="o.unit"> {{ o.unit }}</template></dd></div></dl>
      </article>
      <article class="panel charts-panel">
        <div class="panel-title graphical-title"><h2>Graphical</h2></div>
        <div class="graphical-body single-graphical-body">
          <PlotlyChart :data="chartData" :layout="{ xaxis: { title: { text: axisLabel(inputField.label,inputField.unit) } }, yaxis: { title: { text: axisLabel(outputField.label,outputField.unit) } }, showlegend: false }" />
          <div class="select-row">
            <label>Input<select v-model="sweepKey"><option v-for="f in config.fields.filter(f => f.key !== 'periodType')" :key="f.key" :value="f.key">{{ f.label }}</option></select></label>
            <label>Output<select v-model="outputKey"><option v-for="o in config.outputs.filter(o => typeof result[o.key] === 'number')" :key="o.key" :value="o.key">{{ o.label }}</option></select></label>
          </div>
        </div>
      </article>
    </div>
    <article class="background-panel"><div class="background-title"><h2>Background</h2><span>−</span></div><div class="background-body remaining-background"><p>{{ config.background }}</p><p v-if="referenceLinks[id]?.length" class="reference-links"><strong>Online references</strong><br /><template v-for="(reference,index) in referenceLinks[id]" :key="reference.url"><a :href="reference.url" target="_blank" rel="noopener">{{ reference.label }} <span aria-hidden="true">↗</span></a><br v-if="index < referenceLinks[id]!.length-1" /></template></p></div></article>
  </section>
</template>
