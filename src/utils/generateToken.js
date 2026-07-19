import jwt from "jsonwebtoken";

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

export const generateRecoveryToken = (userId) => {
  return jwt.sign(
    { id: userId, purpose: "recovery" },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );
};

export const verifyRecoveryToken = (token) => {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  if (decoded.purpose !== "recovery" || !decoded.id) {
    throw new Error("Invalid recovery token");
  }
  return decoded;
};

export default generateToken;
