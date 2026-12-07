// Sample data. Coordinates are approximate area centres, not real addresses.
export const chargers = [
  { id: 1, kind: 'home', name: "Nimal's Driveway", host: 'Nimal P.', area: 'Colombo 07', lat: 6.9147, lng: 79.8612, connectors: ['Type 2'], powerKw: 7.4, price: 95, rating: 4.9, reviews: 42, hours: '2:00 PM - 8:00 PM', rules: ['Covered porch parking', 'Quiet after 9 PM', 'Close the gate when leaving'] },
  { id: 2, kind: 'home', name: "Kasun's Wallbox", host: 'Kasun R.', area: 'Wattala', lat: 7.0, lng: 79.8918, connectors: ['Type 2'], powerKw: 7.4, price: 110, rating: 4.8, reviews: 34, hours: '6:00 AM - 10:00 PM', rules: ['Wide driveway, fits SUVs', 'Ring the buzzer if locked'] },
  { id: 3, kind: 'public', name: 'Battaramulla Fast Hub', host: 'Public', area: 'Battaramulla', lat: 6.9, lng: 79.918, connectors: ['CCS2', 'CHAdeMO'], powerKw: 60, price: 140, rating: 4.5, reviews: 120, hours: 'Open 24 hours', rules: ['Pay at the charger'] },
  { id: 4, kind: 'home', name: 'Seaside Garage', host: 'Dilini F.', area: 'Negombo', lat: 7.2083, lng: 79.8358, connectors: ['Type 2'], powerKw: 7.4, price: 100, rating: 4.7, reviews: 18, hours: '8:00 AM - 6:00 PM', rules: ['Park in the marked bay', 'No smoking'] },
  { id: 5, kind: 'public', name: 'Mount Lavinia Station', host: 'Public', area: 'Mount Lavinia', lat: 6.8387, lng: 79.8636, connectors: ['CCS2'], powerKw: 50, price: 135, rating: 4.3, reviews: 76, hours: 'Open 24 hours', rules: ['Pay at the charger'] },
  { id: 6, kind: 'home', name: 'Hill View Porch', host: 'Roshan S.', area: 'Kandy', lat: 7.2906, lng: 80.6337, connectors: ['Type 2', 'CHAdeMO'], powerKw: 10, price: 105, rating: 4.6, reviews: 11, hours: '9:00 AM - 7:00 PM', rules: ['Steep driveway, reverse in', 'Tea is on the host'] },
  { id: 7, kind: 'home', name: 'Fort Side Villa', host: 'Amali K.', area: 'Galle', lat: 6.0535, lng: 80.221, connectors: ['Type 2'], powerKw: 7.4, price: 95, rating: 4.9, reviews: 9, hours: '7:00 AM - 5:00 PM', rules: ['Solar powered, best at midday'] },
  { id: 8, kind: 'public', name: 'Kurunegala Rest Stop', host: 'Public', area: 'Kurunegala', lat: 7.4863, lng: 80.3647, connectors: ['CCS2', 'CHAdeMO'], powerKw: 50, price: 130, rating: 4.2, reviews: 58, hours: 'Open 24 hours', rules: ['Pay at the charger'] },
  { id: 9, kind: 'home', name: 'Lake Road Driveway', host: 'Tharindu M.', area: 'Nuwara Eliya', lat: 6.9497, lng: 80.7891, connectors: ['Type 2'], powerKw: 7.4, price: 120, rating: 4.8, reviews: 6, hours: '10:00 AM - 6:00 PM', rules: ['Cold mornings, call before arriving'] },
  { id: 10, kind: 'home', name: 'Southern Garden', host: 'Chamara D.', area: 'Matara', lat: 5.9485, lng: 80.5353, connectors: ['Type 2'], powerKw: 22, price: 98, rating: 4.7, reviews: 14, hours: '8:00 AM - 8:00 PM', rules: ['Three-phase 22 kW supply'] },
]
export const filters = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'type2', label: 'Type 2', test: (c) => c.connectors.includes('Type 2') },
  { id: 'ccs2', label: 'CCS2', test: (c) => c.connectors.includes('CCS2') },
  { id: 'chademo', label: 'CHAdeMO', test: (c) => c.connectors.includes('CHAdeMO') },
  { id: 'fast', label: 'Fast', test: (c) => c.powerKw >= 22 },
]
