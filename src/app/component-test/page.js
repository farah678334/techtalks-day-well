"use client";

import { useState } from "react";
import Button from "../../components/Button";
import Input from "../../components/Input";
import Card from "../../components/Card";

export default function ComponentTestPage() {
  const [email, setEmail] = useState("");

  return (
    <main style={{ padding: "30px", maxWidth: "500px" }}>
      <h1>DayWell Components Test</h1>

      <br />

      <Card title="Create Your Account">
        <Input
          label="Email Address"
          type="email"
          name="email"
          placeholder="Enter your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <br />

        <Button>Sign Up</Button>
      </Card>
    </main>
  );
}