import { describeConformance } from "../describe-conformance.tsx";
import { FixtureButton } from "./FixtureButton.tsx";

describeConformance({
  element: <FixtureButton />,
  refInstanceof: HTMLButtonElement,
});
