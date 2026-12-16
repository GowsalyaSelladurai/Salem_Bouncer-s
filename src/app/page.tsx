import CustomerLayout from "@/portals/customer/layouts/CustomerLayout";
import HomePage from "@/portals/customer/pages/HomePage";

export const metadata = { title: "Home – Salem Bouncers" };

export default function RootPage() {
  return (
    <CustomerLayout>
      <HomePage />
    </CustomerLayout>
  );
}
