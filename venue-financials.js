export const money = new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
export const decimal = new Intl.NumberFormat('en-GB',{maximumFractionDigits:1});

const scenarios = [
  {name:'Cautious',factor:.75},
  {name:'Expected',factor:1},
  {name:'Busy',factor:1.25}
];

export function modelVenue(inputs) {
  const bands = [
    {name:inputs.peakHours ? 'Off-peak' : 'Standard',hours:inputs.hours-inputs.peakHours,occupancy:inputs.occupancy,rate:inputs.rate}
  ];
  if (inputs.peakHours) bands.push({name:'Peak',hours:inputs.peakHours,occupancy:inputs.peakOccupancy,rate:inputs.peakRate});
  const standingCosts = inputs.fixed+inputs.funding+inputs.extrasCost;
  const remainingCosts = standingCosts-inputs.extras;
  const fullContribution = bands.reduce((sum,band)=>sum+inputs.bays*band.hours*(band.rate-inputs.variable),0);
  const breakEven = remainingCosts <= 0 ? '0%' : fullContribution <= 0 ? 'Unreachable at these rates' :
    remainingCosts > fullContribution ? 'Over 100%' : decimal.format(100*remainingCosts/fullContribution)+'%';

  return {
    bands, breakEven,
    scenarios:scenarios.map(({name,factor})=>{
      let booked = 0, bookingTakings = 0;
      for (const band of bands) {
        const bandBookings = inputs.bays*band.hours*Math.min(100,band.occupancy*factor)/100;
        booked += bandBookings;
        bookingTakings += bandBookings*band.rate;
      }
      const totalTakings = bookingTakings+inputs.extras;
      const totalCosts = booked*inputs.variable+standingCosts;
      return {name,booked,bookingTakings,totalTakings,totalCosts,balance:totalTakings-totalCosts};
    })
  };
}
