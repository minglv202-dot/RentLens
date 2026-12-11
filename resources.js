// Source links and limited factual observations, not scraped or live inventory.
export const checked='2026-12-12';
export const sources=[
['Kotwijs','University housing','https://kotwijs.be/','Public housing platform for rooms and studios.'],
['KU Leuven Stuvo','University housing','https://www.kuleuven.be/english/life-at-ku-leuven/housing/students/index.html','Official university residence and application information.'],
['KU Leuven Apartments','University housing','https://www.kuleuven.be/english/life-at-ku-leuven/money-matters/residenties/apartments/overview','Furnished apartment; verify eligibility and date.'],
['Living Stone','Agency','https://living-stone.be/te-huur','Apartments, houses and studios in Leuven and surroundings.'],
['Zimmo','Marketplace','https://www.zimmo.be/nl/leuven/te-huur/','Browse listings by location, price and type.'],
['Immoscoop','Marketplace','https://www.immoscoop.be/en/search/for-rent/leuven','Browse listings by location, price and type.'],
['Immoweb','Marketplace','https://www.immoweb.be/','General Belgian rental marketplace.'],
['Studentcomfort','Student residence','https://www.studentcomfort.be/en/location/kot-in-leuven/','Student rooms, studios and shared accommodation.'],
['Xior','Student residence','https://www.xiorstudenthousing.eu/belgium/leuven/','Furnished student residences.'],
['Wilgimmo','Student residence','https://www.wilge.be/nl/residenties/leuven','Student residences, including rooms and studios.'],
['HousingAnywhere','Marketplace','https://housinganywhere.com/s/Leuven--Belgium/apartment-for-rent','International and furnished rentals.']
].map(([name,type,url,description])=>({name,type,url,description}));
const ku='https://www.kuleuven.be/english/life-at-ku-leuven/money-matters/residenties/apartments/overview';
const sc='https://www.studentcomfort.be/en/aanbod/';
const semester='Provider reports semester 2 (2026–27); check individual room.';
const eligibility='Eligibility and individual availability apply; see university conditions.';
export const leads=[
['regina','Regina Mundi','Janseniusstraat 38, Leuven','Student room','Studentcomfort',405,true,100,10,1,sc+'residentie-regina-mundi-janseniusstraat-38/',semester],
['olympus','Olympus','Blijde Inkomststraat 110–116, Leuven','Student room','Studentcomfort',595,true,null,null,1,sc+'blijde-inkomststraat-110-116/',semester],
['diest195','Diestsestraat Studios','Diestsestraat 195C, Leuven','Studio','Studentcomfort',815,true,null,null,1,sc+'diestestraat-195c-studio/',semester],
['eliana','Eliana','Tiensevest 37, Leuven','Apartment','Studentcomfort',1250,true,null,null,2,sc+'tiensevest-37-residentie-eliana/','Availability varies; check the residence page.'],
['flint','De Flint','Leuven','Student room','Wilgimmo',454,true,null,null,1,'https://www.wilgimmo.be/en/residence/de-flint','Almost fully booked in source; enquire first.'],
['parijs','Parijsstraat apartments','Parijsstraat 72A, Leuven','Apartment','KU Leuven',1340,false,null,null,2,ku,eligibility],
['ladeuze','Ladeuzeplein apartments','Ladeuzeplein 30, Leuven','Apartment','KU Leuven',1390,true,null,null,2,ku,eligibility],
['minder1','Minderbroedersstraat 8A-0401','Minderbroedersstraat 8A, Leuven','Apartment','KU Leuven',1150,false,null,null,1,ku,eligibility],
['minder2','Minderbroedersstraat 8A-0301','Minderbroedersstraat 8A, Leuven','Apartment','KU Leuven',1340,false,null,null,2,ku,eligibility],
['minder3','Minderbroedersstraat 8B','Minderbroedersstraat 8B, Leuven','Apartment','KU Leuven',1465,false,null,null,3,ku,eligibility],
['hogeschool','Hogeschoolplein apartment','Hogeschoolplein 3, Leuven','Apartment','KU Leuven',1216,false,null,null,1,ku,eligibility]
].map(([id,name,address,type,provider,rent,starting,fees,area,bedrooms,url,note])=>({id,name,address,type,provider,rent,starting,fees,area,bedrooms,url,note}));
export function filterResources(items,query,type){const q=query.trim().toLowerCase();return items.filter(x=>(!type||x.type===type)&&(!q||[x.name,x.address,x.provider,x.type].join(' ').toLowerCase().includes(q)));}
