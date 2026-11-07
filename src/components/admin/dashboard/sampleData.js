/**
 * Centralized dummy values for sections where database schema/tables are not yet implemented.
 * Every dummy value here is labeled with a "Sample data" badge in the UI.
 */

export const sampleData = {
  // Section 3: Fees (Dummy data)
  fees: {
    toCollect: 24000,
    collected: 18400,
    stillToCollect: 5600,
    studentsUnpaid: 14,
    // Formula to implement later:
    // fee to collect = sport rate * min(sessions held, 12) / 12, Standard batch only
  },

  // Section 5: Coaches (Dummy sport values until coaches.sport column is added to PostgreSQL)
  coachSports: {
    "Mohammed Anas": "Football",
    "Coach Farhan": "Kho Kho",
    defaultSport: "Swimming",
  },
};

/**
 * Returns dummy sport for coach name
 */
export function getDummyCoachSport(coachName) {
  if (!coachName) return sampleData.coachSports.defaultSport;
  const match = Object.keys(sampleData.coachSports).find(
    (name) => coachName.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(coachName.toLowerCase())
  );
  return match ? sampleData.coachSports[match] : sampleData.coachSports.defaultSport;
}
