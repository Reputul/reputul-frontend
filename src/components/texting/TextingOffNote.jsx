// ADDED (texting setup): why requests go by email for now, with the way to turn texting on.
import React from "react";
import { Link } from "react-router-dom";
import { TEXTING_OFF } from "../customers/textConsent";

const TextingOffNote = ({ onLeave }) => (
  <>
    {TEXTING_OFF}{" "}
    <Link
      to="/settings/texting"
      onClick={onLeave}
      className="font-bold text-[#7d2ae8] hover:text-purple-700 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
    >
      Set up texting
    </Link>
  </>
);

export default TextingOffNote;
