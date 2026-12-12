// Source links and limited factual observations, not scraped or live inventory.
export const checked='2026-12-12';
export const sources=[
['Kotwijs','University housing','https://kotwijs.be/','Public housing platform for rooms and studios.'],
['KU Leuven Stuvo','University housing','https://www.kuleuven.be/english/life-at-ku-leuven/housing/students/index.html','Official university residence and application information.'],
['KU Leuven Apartments','University housing','https://www.kuleuven.be/residenties/apartments/overview','Furnished apartment; verify eligibility and date.'],
['Living Stone','Agency','https://living-stone.be/te-huur','Apartments, houses and studios in Leuven and surroundings.'],
['Zimmo','Marketplace','https://www.zimmo.be/nl/leuven/te-huur/','Browse listings by location, price and type.'],
['Immoscoop','Marketplace','https://www.immoscoop.be/en/search/for-rent/leuven','Browse listings by location, price and type.'],
['Immoweb','Marketplace','https://www.immoweb.be/','General Belgian rental marketplace.'],
['Studentcomfort','Student residence','https://www.studentcomfort.be/en/location/kot-in-leuven/','Student rooms, studios and shared accommodation.'],
['Xior','Student residence','https://www.xiorstudenthousing.eu/belgium/leuven/','Furnished student residences.'],
['Wilgimmo','Student residence','https://www.wilge.be/nl/residenties/leuven','Student residences, including rooms and studios.'],
['HousingAnywhere','Marketplace','https://housinganywhere.com/s/Leuven--Belgium/apartment-for-rent','International and furnished rentals.']
].map(([name,type,url,description])=>({name,type,url,description}));
export function filterResources(items,query,type){const q=query.trim().toLowerCase();return items.filter(x=>(!type||x.type===type)&&(!q||[x.name,x.address,x.provider,x.type].join(' ').toLowerCase().includes(q)));}
