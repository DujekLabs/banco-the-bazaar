"use strict";
const {congelar}=require("../comunes/base.cjs");
const builds=congelar([
  {
    "id": "vuelo",
    "name": "Vuelo y quemadura",
    "hero": "Stelle",
    "cover": "437a6ee6-741d-4119-931a-8a2662cf038e",
    "wins": 10,
    "prestige": 20,
    "level": 11,
    "day": 10,
    "hp": 3948,
    "board": [
      [
        "cfca6975-d74c-41b1-a179-ae796058ca18",
        "Oro"
      ],
      [
        "223bc3f1-8dc6-429b-8c17-af64b24836ec",
        "Oro",
        "Fiery"
      ],
      [
        "314136b6-8ee8-4ac9-8560-de5249c96e3e",
        "Oro"
      ],
      [
        "62b6d48b-90e5-41a8-8fa1-aa6ba11a7303",
        "Diamante"
      ],
      [
        "437a6ee6-741d-4119-931a-8a2662cf038e",
        "Diamante"
      ],
      [
        "e8dea331-db8e-4f11-84ad-1869c6d593b5",
        "Plata"
      ],
      [
        "e793c9e1-072d-412f-8761-2dee7276fb89",
        "Oro"
      ]
    ],
    "skills": [
      [
        "53315fc2-ef04-45fc-b269-9d4932c52621",
        "Plata"
      ],
      [
        "5f8f1de0-f634-4ae4-80f8-a173f624b11d",
        "Oro"
      ],
      [
        "ab4d7a85-3eb2-43e8-aa11-f94581f5690f",
        "Diamante"
      ]
    ],
    "notes": "Victoria perfecta. Hay cinco habilidades adicionales sin identificar."
  },
  {
    "id": "dragon",
    "name": "Corazón de Dragón",
    "hero": "Stelle",
    "cover": "2f4625b6-42e1-42e8-9f50-82edf038fac1",
    "wins": 10,
    "prestige": 19,
    "level": 12,
    "hp": 4760,
    "board": [
      [
        "314136b6-8ee8-4ac9-8560-de5249c96e3e",
        "Diamante"
      ],
      [
        "4739a012-8704-44f8-acbd-032f37c41770",
        "Oro"
      ],
      [
        "437a6ee6-741d-4119-931a-8a2662cf038e",
        "Diamante",
        "Toxic"
      ],
      [
        "c8e95316-8a46-43cd-8fc7-09ce609e8b38",
        "Oro"
      ],
      [
        "2f4625b6-42e1-42e8-9f50-82edf038fac1",
        "Legendaria"
      ]
    ],
    "skills": [],
    "notes": "Diez victorias. El Corazón de Dragón llegó como reliquia de monstruo. Las habilidades y el día final están sin confirmar."
  },
  {
    "id": "frio",
    "name": "Frío, quemadura y veneno",
    "hero": "Jules",
    "cover": "a8b604d0-de28-400f-8a4b-d5b29ccfba27",
    "wins": 10,
    "prestige": 20,
    "level": 11,
    "hp": 3900,
    "board": [
      [
        "c49dac47-a0e1-45db-bfe7-e84fe740d9ef",
        "Plata"
      ],
      [
        "62b2855d-cd2d-46cb-963b-0c191f8b7a10",
        "Plata"
      ],
      [
        "d6eda7aa-d4fa-4992-88c7-87b89fe7f5ec",
        "Oro"
      ],
      [
        "a8b604d0-de28-400f-8a4b-d5b29ccfba27",
        "Oro"
      ],
      [
        "0d227497-f57f-44ef-98a8-15791e710fb6",
        "Oro",
        "Toxic"
      ],
      [
        "c0455f22-2fb9-4ce6-a65f-e874e3d86ff0",
        "Plata",
        "Toxic"
      ],
      [
        "e6d331a7-c0e3-4619-9eee-c7c5023969bb",
        "Diamante"
      ]
    ],
    "skills": [],
    "sockets": {
      "0": "?",
      "4": "frío",
      "6": "?",
      "8": "?"
    },
    "notes": "Victoria perfecta. Añada Excelente y el encantamiento tóxico de Salsa Picante quedan por confirmar. Se registraron los huecos 1, 5, 7 y 9. El frío del 5 se infiere del Refrigerador. Faltan las habilidades y el día final."
  }
]);
function uso({hero}){const usage=new Map();for(const build of builds){if(hero&&hero!=="Common"&&build.hero!==hero)continue;for(const id of new Set([...build.board,...build.skills].map(([id])=>id)))usage.set(id,(usage.get(id)||0)+1);}return usage;}
module.exports={consultar:()=>builds,uso};
