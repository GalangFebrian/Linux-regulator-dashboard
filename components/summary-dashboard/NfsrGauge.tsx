"use client";
import React from "react";
import GenericGauge from "./GenericGauge";

interface Props {
  value?: number;
  label: string;
}

export default function NsfrGauge({ value = 0, label }: Props) {
  return (
    <GenericGauge
      value={value}
      label={label}
    />
  );
}
