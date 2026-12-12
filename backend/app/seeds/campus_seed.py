"""Seed helper for the clearly labelled Synthetic University Campus baseline."""

from sqlalchemy.orm import Session

from app.models.infrastructure import (
    Dependency,
    Environment,
    InfrastructureComponent,
)


def seed_synthetic_campus(db: Session) -> Environment:
    """Create a fresh synthetic Northbridge University Campus environment in the DB."""
    env = Environment(
        name="Northbridge University Campus (Synthetic Sample)",
        description=(
            "Hypothetical university campus baseline for modeling electrical, water, "
            "network, academic, medical, residential, and transit dependencies."
        ),
        environment_type="university_campus",
        is_synthetic=True,
    )
    db.add(env)
    db.flush()

    raw_components = [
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
    ]

    by_key: dict[str, InfrastructureComponent] = {}
    for item in raw_components:
        key = item.pop("key")
        comp = InfrastructureComponent(environment_id=env.id, **item)
        db.add(comp)
        by_key[key] = comp

    db.flush()

    raw_dependencies = [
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
    ]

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
