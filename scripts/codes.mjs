// Shared by the build scripts. Importing this file does nothing else.
// SOC codes (no dash). Keep in step with SOC in lib/markets.ts.
export const SOCS = [
  "132051", "413031", "132041", "132052", "131041", "132011", "151252", "151254", "152051",
  "113021", "151255", "413091", "131161", "131111", "151211", "131020", "131081", "191042",
  "119111", "172141", "131082", "419022", "119141", "272012", "413011", "131131", "273031",
  // Recruiting & HR, research, legal, education, public health, construction
  "131071", "113121", "151221", "193022", "232011", "193011", "191041", "211091", "119021",
  "252021", "252031", "251199", "194061", "119033", "211012", "259031", "119032", "253041",
];
// Metro (MSA) codes. The Bay Area is San Francisco plus San Jose.
export const METROS = {
  "New York City": ["35620"], "San Francisco Bay Area": ["41860", "41940"], Boston: ["14460"],
  Chicago: ["16980"], "Los Angeles": ["31080"], Seattle: ["42660"], "Washington, DC": ["47900"],
  Austin: ["12420"], Dallas: ["19100"], Houston: ["26420"], Atlanta: ["12060"], Charlotte: ["16740"],
  Denver: ["19740"], Miami: ["33100"], Philadelphia: ["37980"],
};

