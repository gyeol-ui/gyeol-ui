import { describeConformance } from "../describe-conformance.tsx";
import { FixtureButton } from "./FixtureButton.tsx";

describeConformance(<FixtureButton />, { refInstanceof: HTMLButtonElement });
