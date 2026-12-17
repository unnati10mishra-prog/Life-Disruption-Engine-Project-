"""Multi-environment synthetic preset seeders (University Campus, Hospital, City, Industrial)."""

from sqlalchemy.orm import Session

from app.models.infrastructure import (
    Dependency,
    Environment,
    InfrastructureComponent,
)


def _insert_preset(
    db: Session,
    *,
    name: str,
    description: str,
    environment_type: str,
    raw_components: list[dict],
    raw_dependencies: list[tuple[str, str, str, float, str]],
) -> Environment:
    """Persist one complete synthetic preset environment with components and links."""
    env = Environment(
        name=name,
        description=description,
        environment_type=environment_type,
        is_synthetic=True,
    )
    db.add(env)
    db.flush()

    by_key: dict[str, InfrastructureComponent] = {}
    for item in raw_components:
        item_copy = dict(item)
        key = item_copy.pop("key")
        comp = InfrastructureComponent(environment_id=env.id, **item_copy)
        db.add(comp)
        by_key[key] = comp

    db.flush()

    for src_key, dst_key, dep_type, strength, desc in raw_dependencies:
        db.add(
            Dependency(
                environment_id=env.id,
                source_id=by_key[src_key].id,
                dependent_id=by_key[dst_key].id,
                dependency_type=dep_type,
                dependency_strength=strength,
                description=desc,
            )
        )

    db.commit()
    db.refresh(env)
    return env


def seed_university_campus(db: Session) -> Environment:
    """Create a synthetic University Campus environment."""
    return _insert_preset(
        db,
        name="Northbridge University Campus (Synthetic Sample)",
        description=(
            "Hypothetical university campus baseline for modeling electrical, water, "
            "network, academic, medical, residential, and transit dependencies."
        ),
        environment_type="university_campus",
        raw_components=[
            {
                "key": "substation",
                "code": "PWR-01",
                "name": "Main Electrical Substation",
                "category": "power",
                "description": "Primary 33kV/11kV campus step-down substation feeding academic, utility, and residential blocks.",
                "criticality": 5,
                "capacity_label": "18 MVA",
                "backup_capacity": 0.10,
                "location_data": {"x": -18, "y": 0, "z": -14, "width": 6.5, "depth": 5.5, "height": 3.4, "rotationY": 0, "archetype": "substation"},
            },
            {
                "key": "water_tower",
                "code": "WTR-01",
                "name": "Central Water Pumping & Tower",
                "category": "water",
                "description": "Elevated potable water reservoir and electric booster pump station serving campus distribution.",
                "criticality": 5,
                "capacity_label": "1.2 ML",
                "backup_capacity": 0.25,
                "location_data": {"x": -17, "y": 0, "z": 10, "width": 5.0, "depth": 5.0, "height": 9.2, "rotationY": 0, "archetype": "water_tower"},
            },
            {
                "key": "network_hub",
                "code": "NET-01",
                "name": "Campus Core Network Hub",
                "category": "network",
                "description": "Central fibre aggregation node, campus routing core, and rooftop microwave uplink.",
                "criticality": 4,
                "capacity_label": "40 Gbps",
                "backup_capacity": 0.30,
                "location_data": {"x": -4, "y": 0, "z": -13, "width": 5.2, "depth": 4.8, "height": 5.0, "rotationY": 0, "archetype": "network_hub"},
            },
            {
                "key": "academic_eng",
                "code": "ACD-01",
                "name": "Engineering Academic Block",
                "category": "academic",
                "description": "Four-storey instructional and laboratory wing with HVAC chillers and lecture halls.",
                "criticality": 3,
                "capacity_label": "2,400 seats",
                "backup_capacity": 0.05,
                "location_data": {"x": 2, "y": 0, "z": -2, "width": 11.0, "depth": 7.2, "height": 7.8, "rotationY": 0, "archetype": "academic_block"},
            },
            {
                "key": "library",
                "code": "ACD-02",
                "name": "Central Research Library",
                "category": "academic",
                "description": "Quiet study atrium, digital archives, and climate-controlled reading floors.",
                "criticality": 3,
                "capacity_label": "1,100 seats",
                "backup_capacity": 0.10,
                "location_data": {"x": 15, "y": 0, "z": -6, "width": 8.6, "depth": 8.2, "height": 6.2, "rotationY": 0, "archetype": "library"},
            },
            {
                "key": "medical",
                "code": "MED-01",
                "name": "Campus Medical Centre",
                "category": "medical",
                "description": "Primary care clinic, triage unit, and cold-chain pharmacy requiring uninterrupted power and water.",
                "criticality": 5,
                "capacity_label": "45 beds",
                "backup_capacity": 0.55,
                "location_data": {"x": 14, "y": 0, "z": 9, "width": 8.4, "depth": 6.0, "height": 4.8, "rotationY": 0, "archetype": "medical_clinic"},
            },
            {
                "key": "hostel_north",
                "code": "HST-01",
                "name": "Student Hostel — North Wing",
                "category": "hostel",
                "description": "Residential hall housing 650 students; depends on campus water, power, and Wi-Fi.",
                "criticality": 4,
                "capacity_label": "650 beds",
                "backup_capacity": 0.05,
                "location_data": {"x": -5, "y": 0, "z": 14, "width": 9.8, "depth": 4.8, "height": 7.0, "rotationY": 0, "archetype": "hostel_wing"},
            },
            {
                "key": "hostel_south",
                "code": "HST-02",
                "name": "Student Hostel — South Wing",
                "category": "hostel",
                "description": "Residential hall and dining hall complex serving 550 students.",
                "criticality": 4,
                "capacity_label": "550 beds",
                "backup_capacity": 0.05,
                "location_data": {"x": 6, "y": 0, "z": 16, "width": 9.2, "depth": 4.8, "height": 6.4, "rotationY": 0, "archetype": "hostel_wing"},
            },
            {
                "key": "transit",
                "code": "TRN-01",
                "name": "Campus Transit & Shuttle Hub",
                "category": "transport",
                "description": "Main campus perimeter shuttle bay, electric bus chargers, and gate access control.",
                "criticality": 2,
                "capacity_label": "14 bays",
                "backup_capacity": 0.15,
                "location_data": {"x": -18, "y": 0, "z": 21, "width": 8.0, "depth": 4.4, "height": 2.8, "rotationY": 0, "archetype": "transit_hub"},
            },
            {
                "key": "emergency",
                "code": "EMG-01",
                "name": "Campus Emergency Operations Post",
                "category": "emergency",
                "description": "Security dispatch, campus radio repeater, and emergency coordination desk.",
                "criticality": 5,
                "capacity_label": "24/7 dispatch",
                "backup_capacity": 0.65,
                "location_data": {"x": 17, "y": 0, "z": -17, "width": 5.4, "depth": 4.6, "height": 3.6, "rotationY": 0, "archetype": "emergency_post"},
            },
        ],
        raw_dependencies=[
            ("substation", "water_tower", "power_supply", 0.85, "Booster pumps rely on 11kV substation feed."),
            ("substation", "network_hub", "power_supply", 0.90, "Core network racks draw primary power from Main Substation."),
            ("substation", "academic_eng", "power_supply", 0.90, "Labs, lighting, and HVAC chillers depend on campus power."),
            ("substation", "library", "power_supply", 0.80, "Library climate and workstations rely on grid feed."),
            ("substation", "medical", "power_supply", 0.85, "Medical equipment and cold-chain storage require stable power."),
            ("substation", "hostel_north", "power_supply", 0.85, "Residential lighting, lifts, and heating."),
            ("substation", "hostel_south", "power_supply", 0.85, "Residential and dining kitchen electrical load."),
            ("substation", "transit", "power_supply", 0.60, "Shuttle chargers and automated perimeter gates."),
            ("water_tower", "medical", "water_supply", 0.90, "Sanitation and clinical sterilisation water supply."),
            ("water_tower", "hostel_north", "water_supply", 0.85, "Domestic water supply for 650 residents."),
            ("water_tower", "hostel_south", "water_supply", 0.85, "Domestic and kitchen water supply."),
            ("network_hub", "academic_eng", "data_link", 0.50, "Campus instructional network and lab telemetry."),
            ("network_hub", "library", "data_link", 0.65, "Digital archive access and catalog systems."),
            ("network_hub", "emergency", "data_link", 0.60, "IP dispatch and CCTV backhaul (radio backup exists)."),
        ],
    )


def seed_hospital_complex(db: Session) -> Environment:
    """Create a synthetic Hospital Complex environment."""
    return _insert_preset(
        db,
        name="Metro General Hospital Complex (Synthetic Sample)",
        description=(
            "Hypothetical regional hospital campus modeling surgical ICU wings, "
            "clinical water purification, standby power, HIS network, and ambulance dispatch."
        ),
        environment_type="hospital",
        raw_components=[
            {
                "key": "grid_sub",
                "code": "PWR-H1",
                "name": "Hospital Primary Grid Substation",
                "category": "power",
                "description": "Dual-feeder utility intake serving clinical and support pavilions.",
                "criticality": 5,
                "capacity_label": "12 MVA",
                "backup_capacity": 0.15,
                "location_data": {"x": -18, "y": 0, "z": -12, "width": 6.8, "depth": 5.4, "height": 3.5, "rotationY": 0, "archetype": "substation"},
            },
            {
                "key": "gen_plant",
                "code": "PWR-H2",
                "name": "Standby Diesel & UPS Plant",
                "category": "power",
                "description": "Automatic transfer switchgear and diesel backup turbines for life-safety circuits.",
                "criticality": 5,
                "capacity_label": "6 MVA",
                "backup_capacity": 0.70,
                "location_data": {"x": -18, "y": 0, "z": -2, "width": 6.2, "depth": 4.8, "height": 3.8, "rotationY": 0, "archetype": "substation"},
            },
            {
                "key": "water_plant",
                "code": "WTR-H1",
                "name": "RO Water & Sterilisation Reservoir",
                "category": "water",
                "description": "Potable reserve and reverse-osmosis treatment tower for dialysis and theatres.",
                "criticality": 5,
                "capacity_label": "850 kL",
                "backup_capacity": 0.35,
                "location_data": {"x": -16, "y": 0, "z": 12, "width": 5.2, "depth": 5.2, "height": 8.8, "rotationY": 0, "archetype": "water_tower"},
            },
            {
                "key": "his_hub",
                "code": "NET-H1",
                "name": "Clinical IT & Telemetry Core",
                "category": "network",
                "description": "Electronic health records, PACS imaging storage, and nurse-call routing.",
                "criticality": 5,
                "capacity_label": "20 Gbps",
                "backup_capacity": 0.45,
                "location_data": {"x": -3, "y": 0, "z": -13, "width": 5.6, "depth": 4.8, "height": 4.6, "rotationY": 0, "archetype": "network_hub"},
            },
            {
                "key": "icu_wing",
                "code": "MED-H1",
                "name": "Surgical & ICU Pavilion",
                "category": "medical",
                "description": "Operating theatres, intensive care beds, and negative-pressure isolation rooms.",
                "criticality": 5,
                "capacity_label": "120 ICU beds",
                "backup_capacity": 0.40,
                "location_data": {"x": 3, "y": 0, "z": -2, "width": 12.0, "depth": 7.6, "height": 7.2, "rotationY": 0, "archetype": "medical_clinic"},
            },
            {
                "key": "triage_wing",
                "code": "MED-H2",
                "name": "Emergency Trauma & Triage Wing",
                "category": "medical",
                "description": "24/7 trauma intake, emergency imaging, and acute stabilization bays.",
                "criticality": 5,
                "capacity_label": "60 bays",
                "backup_capacity": 0.35,
                "location_data": {"x": 15, "y": 0, "z": 8, "width": 9.2, "depth": 6.2, "height": 5.2, "rotationY": 0, "archetype": "medical_clinic"},
            },
            {
                "key": "diag_lab",
                "code": "ACD-H1",
                "name": "Pathology & Cold-Chain Pharmacy",
                "category": "academic",
                "description": "Automated blood diagnostics, vaccine refrigeration, and clinical compounding.",
                "criticality": 4,
                "capacity_label": "4,000 tests/day",
                "backup_capacity": 0.25,
                "location_data": {"x": 15, "y": 0, "z": -7, "width": 8.4, "depth": 6.4, "height": 5.8, "rotationY": 0, "archetype": "library"},
            },
            {
                "key": "ambulance_bay",
                "code": "TRN-H1",
                "name": "Ambulance & Oxygen Logistics Bay",
                "category": "transport",
                "description": "Ambulance fleet dispatch canopy and medical oxygen cylinder dock.",
                "criticality": 4,
                "capacity_label": "12 bays",
                "backup_capacity": 0.20,
                "location_data": {"x": -4, "y": 0, "z": 14, "width": 9.0, "depth": 4.8, "height": 3.2, "rotationY": 0, "archetype": "transit_hub"},
            },
        ],
        raw_dependencies=[
            ("grid_sub", "water_plant", "power_supply", 0.85, "RO treatment skids and booster pumps require electric power."),
            ("grid_sub", "his_hub", "power_supply", 0.85, "Primary power feed for hospital server racks."),
            ("grid_sub", "icu_wing", "power_supply", 0.80, "HVAC air-handling and theatre lighting."),
            ("grid_sub", "triage_wing", "power_supply", 0.80, "Imaging scanners and emergency bay power."),
            ("grid_sub", "diag_lab", "power_supply", 0.90, "Cold-chain freezers and automated analyzers."),
            ("gen_plant", "icu_wing", "power_supply", 0.45, "Standby life-safety transfer feed."),
            ("water_plant", "icu_wing", "water_supply", 0.90, "Sterile surgical wash and chiller makeup water."),
            ("water_plant", "triage_wing", "water_supply", 0.85, "Decontamination and clinical sanitation."),
            ("water_plant", "diag_lab", "water_supply", 0.70, "Purified laboratory reagent water."),
            ("his_hub", "icu_wing", "data_link", 0.60, "Bedside monitor telemetry and digital charts."),
            ("his_hub", "triage_wing", "data_link", 0.65, "Triage intake and radiology PACS."),
            ("ambulance_bay", "triage_wing", "physical_access", 0.50, "Patient transfer and oxygen resupply."),
        ],
    )


def seed_city_district(db: Session) -> Environment:
    """Create a synthetic City District environment."""
    return _insert_preset(
        db,
        name="Riverton Metro District (Synthetic Sample)",
        description=(
            "Hypothetical urban civic district modeling municipal power, water supply, "
            "transit interchange, civic offices, clinic, and residential blocks."
        ),
        environment_type="city",
        raw_components=[
            {
                "key": "district_pwr",
                "code": "PWR-C1",
                "name": "District Grid Substation",
                "category": "power",
                "description": "Urban 66kV/11kV step-down substation serving downtown Riverton.",
                "criticality": 5,
                "capacity_label": "45 MVA",
                "backup_capacity": 0.10,
                "location_data": {"x": -19, "y": 0, "z": -14, "width": 7.2, "depth": 5.8, "height": 3.8, "rotationY": 0, "archetype": "substation"},
            },
            {
                "key": "city_water",
                "code": "WTR-C1",
                "name": "Municipal Elevated Reservoir",
                "category": "water",
                "description": "District pressure tower supplying residential and commercial mains.",
                "criticality": 5,
                "capacity_label": "3.5 ML",
                "backup_capacity": 0.25,
                "location_data": {"x": -18, "y": 0, "z": 11, "width": 5.6, "depth": 5.6, "height": 10.2, "rotationY": 0, "archetype": "water_tower"},
            },
            {
                "key": "metro_net",
                "code": "NET-C1",
                "name": "Metro Fiber & Signal Control Hub",
                "category": "network",
                "description": "Telecom exchange and urban traffic-signal coordination servers.",
                "criticality": 5,
                "capacity_label": "100 Gbps",
                "backup_capacity": 0.35,
                "location_data": {"x": -3, "y": 0, "z": -14, "width": 5.8, "depth": 5.0, "height": 5.8, "rotationY": 0, "archetype": "network_hub"},
            },
            {
                "key": "transit_hub",
                "code": "TRN-C1",
                "name": "Central Rail & Bus Interchange",
                "category": "transport",
                "description": "Regional commuter terminal, ticketing gates, and electric bus charging.",
                "criticality": 4,
                "capacity_label": "28k pax/day",
                "backup_capacity": 0.15,
                "location_data": {"x": -17, "y": 0, "z": 21, "width": 10.5, "depth": 5.0, "height": 3.4, "rotationY": 0, "archetype": "transit_hub"},
            },
            {
                "key": "civic_hall",
                "code": "ACD-C1",
                "name": "Civic Administration & Records Hall",
                "category": "academic",
                "description": "Municipal services centre, public archives, and permit offices.",
                "criticality": 3,
                "capacity_label": "1,400 staff",
                "backup_capacity": 0.15,
                "location_data": {"x": 2, "y": 0, "z": -2, "width": 10.6, "depth": 7.8, "height": 8.2, "rotationY": 0, "archetype": "library"},
            },
            {
                "key": "urgent_clinic",
                "code": "MED-C1",
                "name": "Riverton Urgent Care Centre",
                "category": "medical",
                "description": "District emergency clinic and public health vaccination centre.",
                "criticality": 5,
                "capacity_label": "80 beds",
                "backup_capacity": 0.50,
                "location_data": {"x": 15, "y": 0, "z": 9, "width": 8.8, "depth": 6.0, "height": 5.0, "rotationY": 0, "archetype": "medical_clinic"},
            },
            {
                "key": "res_north",
                "code": "HST-C1",
                "name": "Riverside Apartments — Block A",
                "category": "hostel",
                "description": "Multi-storey urban housing block relying on district water, lifts, and grid.",
                "criticality": 4,
                "capacity_label": "420 units",
                "backup_capacity": 0.05,
                "location_data": {"x": -4, "y": 0, "z": 15, "width": 9.6, "depth": 5.2, "height": 8.4, "rotationY": 0, "archetype": "hostel_wing"},
            },
            {
                "key": "res_south",
                "code": "HST-C2",
                "name": "Riverside Apartments — Block B",
                "category": "hostel",
                "description": "Mixed-use housing and ground-level grocery retail block.",
                "criticality": 4,
                "capacity_label": "380 units",
                "backup_capacity": 0.05,
                "location_data": {"x": 15, "y": 0, "z": -6, "width": 9.2, "depth": 5.2, "height": 7.6, "rotationY": 0, "archetype": "academic_block"},
            },
            {
                "key": "eoc_post",
                "code": "EMG-C1",
                "name": "Municipal Emergency Operations",
                "category": "emergency",
                "description": "City 911/dispatch coordination bunker and radio tower.",
                "criticality": 5,
                "capacity_label": "District HQ",
                "backup_capacity": 0.70,
                "location_data": {"x": 17, "y": 0, "z": -16, "width": 6.0, "depth": 5.0, "height": 4.2, "rotationY": 0, "archetype": "emergency_post"},
            },
        ],
        raw_dependencies=[
            ("district_pwr", "city_water", "power_supply", 0.85, "District pump stations depend on 11kV grid."),
            ("district_pwr", "metro_net", "power_supply", 0.90, "Telecom exchange primary power."),
            ("district_pwr", "transit_hub", "power_supply", 0.80, "Rail signalling and station power."),
            ("district_pwr", "civic_hall", "power_supply", 0.85, "Building HVAC, lifts, and lighting."),
            ("district_pwr", "urgent_clinic", "power_supply", 0.85, "Clinical power feed."),
            ("district_pwr", "res_north", "power_supply", 0.90, "Residential power and elevators."),
            ("district_pwr", "res_south", "power_supply", 0.90, "Residential and retail cold storage."),
            ("city_water", "urgent_clinic", "water_supply", 0.85, "Municipal clinical water."),
            ("city_water", "res_north", "water_supply", 0.85, "Domestic water pressure."),
            ("city_water", "res_south", "water_supply", 0.85, "Domestic water pressure."),
            ("metro_net", "transit_hub", "data_link", 0.70, "Signal timing and fare gates."),
            ("metro_net", "eoc_post", "data_link", 0.55, "Dispatch fiber backhaul."),
        ],
    )


def seed_industrial_zone(db: Session) -> Environment:
    """Create a synthetic Industrial & Logistics Park environment."""
    return _insert_preset(
        db,
        name="Portside Industrial & Cold-Storage Zone (Synthetic Sample)",
        description=(
            "Hypothetical industrial park modeling HV feeder, cooling water tower, "
            "SCADA control network, assembly plant, cold-chain warehouse, and freight terminal."
        ),
        environment_type="industrial",
        raw_components=[
            {
                "key": "hv_feeder",
                "code": "PWR-I1",
                "name": "High-Voltage Industrial Feeder",
                "category": "power",
                "description": "Primary 66kV industrial substation powering manufacturing lines and chillers.",
                "criticality": 5,
                "capacity_label": "60 MVA",
                "backup_capacity": 0.10,
                "location_data": {"x": -18, "y": 0, "z": -13, "width": 7.5, "depth": 6.0, "height": 3.8, "rotationY": 0, "archetype": "substation"},
            },
            {
                "key": "cooling_tower",
                "code": "WTR-I1",
                "name": "Process Cooling & Fire Tower",
                "category": "water",
                "description": "Industrial cooling water loop and pressurized fire-suppression reservoir.",
                "criticality": 5,
                "capacity_label": "2.4 ML",
                "backup_capacity": 0.25,
                "location_data": {"x": -17, "y": 0, "z": 11, "width": 5.4, "depth": 5.4, "height": 9.8, "rotationY": 0, "archetype": "water_tower"},
            },
            {
                "key": "scada_hub",
                "code": "NET-I1",
                "name": "SCADA & Automation Control Hub",
                "category": "network",
                "description": "Industrial telemetry PLC network, warehouse inventory, and gate automation.",
                "criticality": 5,
                "capacity_label": "10 Gbps OT",
                "backup_capacity": 0.40,
                "location_data": {"x": -3, "y": 0, "z": -13, "width": 5.5, "depth": 4.8, "height": 4.8, "rotationY": 0, "archetype": "network_hub"},
            },
            {
                "key": "assembly_plant",
                "code": "ACD-I1",
                "name": "Precision Assembly & Cleanroom Plant",
                "category": "academic",
                "description": "Automated manufacturing floor requiring continuous cooling and OT control.",
                "criticality": 4,
                "capacity_label": "4 lines",
                "backup_capacity": 0.15,
                "location_data": {"x": 3, "y": 0, "z": -2, "width": 12.2, "depth": 8.0, "height": 6.2, "rotationY": 0, "archetype": "academic_block"},
            },
            {
                "key": "cold_warehouse",
                "code": "HST-I1",
                "name": "Cold-Chain Logistics Warehouse",
                "category": "hostel",
                "description": "Temperature-controlled storage facility for perishable and pharma freight.",
                "criticality": 4,
                "capacity_label": "18,000 pallets",
                "backup_capacity": 0.30,
                "location_data": {"x": 15, "y": 0, "z": 8, "width": 10.5, "depth": 7.0, "height": 6.8, "rotationY": 0, "archetype": "library"},
            },
            {
                "key": "freight_gate",
                "code": "TRN-I1",
                "name": "Freight Rail & Truck Terminal",
                "category": "transport",
                "description": "Automated weighbridges, gantry cranes, and container dispatch gates.",
                "criticality": 3,
                "capacity_label": "22 bays",
                "backup_capacity": 0.15,
                "location_data": {"x": -5, "y": 0, "z": 15, "width": 10.2, "depth": 4.8, "height": 3.4, "rotationY": 0, "archetype": "transit_hub"},
            },
            {
                "key": "safety_post",
                "code": "EMG-I1",
                "name": "Industrial Fire & Hazmat Post",
                "category": "emergency",
                "description": "On-site fire brigade, gas-leak sensors, and emergency shutoff command.",
                "criticality": 5,
                "capacity_label": "24/7 response",
                "backup_capacity": 0.65,
                "location_data": {"x": 16, "y": 0, "z": -14, "width": 5.8, "depth": 4.8, "height": 3.8, "rotationY": 0, "archetype": "emergency_post"},
            },
        ],
        raw_dependencies=[
            ("hv_feeder", "cooling_tower", "power_supply", 0.90, "Circulation pumps rely on HV feeder."),
            ("hv_feeder", "scada_hub", "power_supply", 0.85, "OT control racks primary power."),
            ("hv_feeder", "assembly_plant", "power_supply", 0.95, "CNC lines and cleanroom air handlers."),
            ("hv_feeder", "cold_warehouse", "power_supply", 0.90, "Industrial refrigeration compressors."),
            ("hv_feeder", "freight_gate", "power_supply", 0.70, "Gantry cranes and gate barriers."),
            ("cooling_tower", "assembly_plant", "water_supply", 0.85, "Process cooling water for machinery."),
            ("cooling_tower", "safety_post", "water_supply", 0.80, "Fire-suppression hydrant pressure."),
            ("scada_hub", "assembly_plant", "data_link", 0.75, "PLC orchestration and quality telemetry."),
            ("scada_hub", "freight_gate", "data_link", 0.65, "Container manifest and gate control."),
        ],
    )


PRESET_SEEDERS = {
    "university_campus": seed_university_campus,
    "hospital": seed_hospital_complex,
    "city": seed_city_district,
    "industrial": seed_industrial_zone,
}


def seed_all_presets(db: Session) -> list[Environment]:
    """Seed all 4 synthetic demonstration environments."""
    return [
        seed_university_campus(db),
        seed_hospital_complex(db),
        seed_city_district(db),
        seed_industrial_zone(db),
    ]
