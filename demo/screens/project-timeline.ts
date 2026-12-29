import type { ProjectTimelineProps } from "@/components/screens/project-timeline";

/** Meridian Works' fit-outs, the Riverside opening and winter upkeep, seen on Dec 28, 2026. */
export const projectTimeline: Omit<ProjectTimelineProps, "className"> = {
  people: ["Salma Idrissi", "Noah Berger", "Inès Laurent", "Karim Haddad", "Lena Fischer", "Yuki Tanaka"],
  projects: [
    { id: "canal", location: "Canal Studio", name: "Canal Studio 3rd floor fit-out" },
    { id: "riverside", location: "Riverside", name: "Riverside opening" },
    { id: "badges", location: "Atlas House", name: "Atlas House badge upgrade" },
    { id: "upkeep", location: "All locations", name: "Winter upkeep" },
  ],
  tasks: [
    { end: "2026-12-04", id: "c1", owner: "Karim Haddad", progress: 100, project: "canal", start: "2026-11-30", status: "done", title: "Survey and measured drawings" },
    { dependsOn: ["c1"], end: "2026-12-11", id: "c2", owner: "Salma Idrissi", progress: 100, project: "canal", start: "2026-12-07", status: "done", title: "Layout sign-off with landlord" },
    { dependsOn: ["c2"], end: "2026-12-23", id: "c3", owner: "Karim Haddad", progress: 100, project: "canal", start: "2026-12-14", status: "done", title: "Strip-out" },
    { dependsOn: ["c3"], end: "2027-01-08", id: "c4", owner: "Lena Fischer", progress: 35, project: "canal", start: "2026-12-28", status: "active", title: "Electrical first fix" },
    { dependsOn: ["c3"], end: "2027-01-13", id: "c5", owner: "Lena Fischer", progress: 0, project: "canal", start: "2027-01-04", status: "planned", title: "Data cabling" },
    { dependsOn: ["c4"], end: "2027-01-22", id: "c6", owner: "Karim Haddad", progress: 0, project: "canal", start: "2027-01-11", status: "planned", title: "Partition walls" },
    { dependsOn: ["c6"], end: "2027-01-29", id: "c7", owner: "Yuki Tanaka", progress: 0, project: "canal", start: "2027-01-25", status: "planned", title: "Acoustic panels for phone booths" },
    { dependsOn: ["c6"], end: "2027-02-03", id: "c8", owner: "Noah Berger", progress: 0, project: "canal", start: "2027-02-01", status: "blocked", title: "Furniture delivery" },
    { dependsOn: ["c5", "c7", "c8"], end: "2027-02-05", id: "c9", owner: "Karim Haddad", progress: 0, project: "canal", start: "2027-02-04", status: "planned", title: "Snagging walkround" },
    { dependsOn: ["c9"], end: "2027-02-08", id: "c10", milestone: true, owner: "Salma Idrissi", progress: 0, project: "canal", start: "2027-02-08", status: "planned", title: "Handover to members" },

    { end: "2026-12-18", id: "r1", owner: "Inès Laurent", progress: 100, project: "riverside", start: "2026-12-07", status: "done", title: "Fire safety certificate" },
    { end: "2027-01-08", id: "r2", owner: "Salma Idrissi", progress: 60, project: "riverside", start: "2026-12-14", status: "active", title: "Hire the front desk team" },
    { dependsOn: ["r1"], end: "2027-01-06", id: "r3", owner: "Lena Fischer", progress: 50, project: "riverside", start: "2026-12-21", status: "active", title: "Wi-Fi and door access install" },
    { dependsOn: ["r3"], end: "2027-01-14", id: "r4", owner: "Noah Berger", progress: 0, project: "riverside", start: "2027-01-07", status: "planned", title: "Furniture install" },
    { end: "2027-01-22", id: "r5", owner: "Yuki Tanaka", progress: 10, project: "riverside", start: "2027-01-04", status: "planned", title: "Launch evening plan" },
    { dependsOn: ["r2", "r4"], end: "2027-01-22", id: "r6", owner: "Salma Idrissi", progress: 0, project: "riverside", start: "2027-01-18", status: "planned", title: "Soft launch with founding members" },
    { dependsOn: ["r5", "r6"], end: "2027-01-25", id: "r7", milestone: true, owner: "Salma Idrissi", progress: 0, project: "riverside", start: "2027-01-25", status: "planned", title: "Doors open" },

    { end: "2026-12-10", id: "a1", owner: "Inès Laurent", progress: 100, project: "badges", start: "2026-12-01", status: "done", title: "Reader vendor shortlist" },
    { dependsOn: ["a1"], end: "2026-12-24", id: "a2", owner: "Lena Fischer", progress: 100, project: "badges", start: "2026-12-15", status: "done", title: "Pilot readers on floor 2" },
    { dependsOn: ["a2"], end: "2026-12-31", id: "a3", owner: "Inès Laurent", progress: 20, project: "badges", start: "2026-12-28", status: "active", title: "Pilot review" },
    { dependsOn: ["a3"], end: "2027-01-08", id: "a4", owner: "Noah Berger", progress: 0, project: "badges", start: "2027-01-04", status: "blocked", title: "Order readers and cards" },
    { dependsOn: ["a4"], end: "2027-01-29", id: "a5", owner: "Lena Fischer", progress: 0, project: "badges", start: "2027-01-11", status: "planned", title: "Floor-by-floor rollout" },
    { dependsOn: ["a4"], end: "2027-02-05", id: "a6", owner: "Yuki Tanaka", progress: 0, project: "badges", start: "2027-01-18", status: "planned", title: "Re-issue member badges" },
    { dependsOn: ["a5", "a6"], end: "2027-02-08", id: "a7", milestone: true, owner: "Inès Laurent", progress: 0, project: "badges", start: "2027-02-08", status: "planned", title: "Old system off" },

    { end: "2026-12-23", id: "o1", owner: "Karim Haddad", progress: 100, project: "upkeep", start: "2026-12-21", status: "done", title: "HVAC service, Atlas House" },
    { end: "2026-12-27", id: "o2", owner: "Yuki Tanaka", progress: 100, project: "upkeep", start: "2026-12-24", status: "done", title: "Deep clean over the holiday close" },
    { end: "2027-01-07", id: "o3", owner: "Karim Haddad", progress: 0, project: "upkeep", start: "2027-01-05", status: "planned", title: "HVAC service, Riverside" },
    { end: "2027-01-12", id: "o4", owner: "Karim Haddad", progress: 0, project: "upkeep", start: "2027-01-12", status: "planned", title: "Lift inspection, Canal Studio" },
    { end: "2027-01-15", id: "o5", milestone: true, owner: "Noah Berger", progress: 0, project: "upkeep", start: "2027-01-15", status: "planned", title: "Building insurance renews" },
  ],
  today: "2026-12-28",
};
