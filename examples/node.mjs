import { search, childrenOf, districts } from "../src/index.mjs";

// English search, Bangla search, and an old-spelling alias.
console.log(search("Gobindaganj")[0]);
console.log(search("গোবিন্দগঞ্জ")[0].path);
console.log(search("Chittagong")[0].name_en); // Chattogram

// Address-form cascade: district -> its upazilas.
const gaibandha = districts.find((d) => d.name_en === "Gaibandha");
console.log(childrenOf(gaibandha.id).map((u) => `${u.name_en} (${u.name_bn})`));
