// Szigorú diák-névsor (28 fő) — csak a listán szereplő nevek léphetnek be.
window.STUDENT_ROSTER = [
  "Bácsik Zsombor",
  "Bartha Norbert",
  "Biró-Zsirnameczki Ádám",
  "Bognár Zsolt Balázs",
  "Boros Barnabás",
  "Boros Máté Levente",
  "Csik Patrik",
  "Főczin Bence",
  "Gere-Nagy Roland",
  "Gulyás Szabolcs",
  "Győri Roland Attila",
  "Keresztesi Arnold Dorián",
  "Kiss Ádám",
  "Kövesi Bálint Zoltán",
  "Mundrák Zsombor",
  "Ötvös Zoltán",
  "Petró Leonárd",
  "Pósán Patrik",
  "Rédai Ferenc",
  "Szabó Viktor Ábrahám",
  "Szabó Zsolt",
  "Sztancs Ármin",
  "Tarcsai Imre Zsolt",
  "Tóth Balázs Zsolt",
  "Tóth Martin Kristóf",
  "Vágó Péter",
  "Vinkler Lajos Szabolcs",
  "Zsiros Gergő Dávid"
];

window.RosterUtil = {
  normalize(str) {
    return String(str || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  },
  slug(name) {
    return this.normalize(name).replace(/\s+/g, "_");
  },
  isValidStudent(name) {
    return window.STUDENT_ROSTER.includes(name);
  },
  findByNormalized(query) {
    const q = this.normalize(query);
    if (!q) return window.STUDENT_ROSTER.slice();
    const parts = q.split(/\s+/);
    return window.STUDENT_ROSTER.filter((fullName) => {
      const n = this.normalize(fullName);
      return parts.every((p) => n.includes(p));
    });
  },
  initials(name) {
    const p = String(name || "").trim().split(/\s+/);
    if (p.length >= 2) return (p[0][0] + p[1][0]).toUpperCase();
    return String(name || "?").slice(0, 2).toUpperCase();
  }
};
