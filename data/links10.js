// December 2026: deals that closed or were agreed in the autumn, and stakes changed by listings.
// Same shape as links8.js. "=EXCHANGE:SYMBOL" stands for a listed company that the automatic layer adds.
module.exports = [
// ---------- closed ----------
["merck","organon",2021,2022,null,"fnd",null,"Spun out of Merck in June 2021",""],
["sunpharma","organon",2026,0,100,"acq",11.75,"Completed 11 December 2026; the largest purchase abroad by an Indian drugmaker",""],
["=NYSE:SYY","jetro",2026,0,100,"acq",29.1,"Completed 16 December 2026",""],
["gip","aes",2026,0,null,"acq",33.4,"Bought with EQT; value includes debt. Completed 2 December 2026",""],
["eqt","aes",2026,0,null,"acq",null,"Bought with Global Infrastructure Partners; completed 2 December 2026",""],
["blackrock","gip",2024,0,100,"acq",12.5,"$3B in cash and about 12 million BlackRock shares; completed October 2024",""],
["merckkgaa","biotechne",2026,0,100,"acq",11.3,"Completed 2 December 2026",""],
["pinault","=XETR:PUM",2018,2026,29,"stk",null,"Came with Kering's 2018 distribution of its Puma shares; sold to Anta for €1.5B in 2026",""],
["=HKEX:2020","=XETR:PUM",2026,0,29.06,"stk",1.7,"Bought from the Pinault family for €1.5B; Anta says it plans no full takeover",""],
["nvidia","spacex",2026,0,0.9,"stk",null,"122.8 million shares in mid-2026",""],
["ltbt","anthropic",2026,0,null,"stk",null,"One Class T share that elects four of the seven directors",""],
// ---------- agreed, not closed ----------
["marvell","=NASDAQ:LITE",2026,0,100,"acq",80.3,"Agreed November 2026","P"],
["crowdstrike","=NASDAQ:ZS",2026,0,100,"acq",43,"Agreed November 2026","P"],
["sanofi","=NASDAQ:INSM",2026,0,100,"acq",41,"Agreed November 2026","P"],
["schneider","=NASDAQ:PTC",2026,0,100,"acq",23.7,"Agreed October 2026","P"],
];
