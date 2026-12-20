
import {
  db,
  json,
  method,
  validateContact,
  rateKey,
  rateLimit,
  originAllowed
} from "./_lib.js";

import { createHash } from "node:crypto";
import { getCountryCallingCode } from "libphonenumber-js/max";

export default async function handler(req, res) {
  if (!method(req, res, ["POST"])) return;

  if (!originAllowed(req)) {
    json(res, 403, { error: "Origine non autorisée." });
    return;
  }

  try {
    if (req.body?.consent !== true) {
      json(res, 400, {
        error: "Le consentement est obligatoire."
      });
      return;
    }

    let contact;

    try {
      contact = validateContact(req.body || {});
    } catch (validationError) {
      json(res, 400, {
        error: validationError.message || "Informations invalides."
      });
      return;
    }

    const database = db();

    const allowed = await rateLimit(
      database,
      `register_${rateKey(req)}`,
      8,
      60 * 60 * 1000
    );

    if (!allowed) {
      json(res, 429, {
        error: "Trop de tentatives. Réessayez plus tard."
      });
      return;
    }

    const id = createHash("sha256")
      .update(contact.phoneE164)
      .digest("hex");

    const ref = database.collection("contacts").doc(id);

    await database.runTransaction(async (transaction) => {
      const existing = await transaction.get(ref);

      if (existing.exists) {
        throw Object.assign(
          new Error("Ce numéro WhatsApp est déjà inscrit."),
          { code: "DUPLICATE", existingName: existing.data()?.fullName || "Contact existant" }
        );
      }

      const now = new Date();

      transaction.create(ref, {
        ...contact,
        countryName: new Intl.DisplayNames(
          ["fr"],
          { type: "region" }
        ).of(contact.country) || contact.country,

        countryCode: "+" + getCountryCallingCode(contact.country),

        createdAt: now,
        updatedAt: now
      });
    });

    json(res, 201, {
      ok: true,
      fullName: contact.fullName,
      generatedName: contact.generatedName,
      phoneE164: contact.phoneE164,
      createdAt: new Date().toISOString(),
      reference: id.slice(0, 10).toUpperCase(),
      message: "Félicitations ! Votre inscription a été effectuée avec succès."
    });

  } catch (error) {
    console.error("ALEX CONTACT REGISTER ERROR:", error);

    if (error.code === "DUPLICATE") {
      json(res, 409, {
        error: `Ce numéro est déjà enregistré sous le nom de "${String(error.existingName || "Contact existant").replace(/[<>]/g, "")}"`
      });
      return;
    }

    json(res, 500, {
      error: "Le service d'inscription est temporairement indisponible. Réessayez plus tard."
    });
  }
}
