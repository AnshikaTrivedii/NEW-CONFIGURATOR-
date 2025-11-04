import React, { useState, useEffect } from 'react';
import { DisplayConfigurator } from './components/DisplayConfigurator';
import { SalesLoginModal } from './components/SalesLoginModal';
import ConfigurationWizard from './components/ConfigurationWizard';
import { SalesUser, salesAPI } from './api/sales';
import { Product } from './types';
import { ConfigurationProvider } from './context/ConfigurationContext';

type UserRole = 'normal' | 'sales' | 'super';

function App() {
  const [userRole, setUserRole] = useState<UserRole>('normal');
  const [salesUser, setSalesUser] = useState<SalesUser | null>(null);
  const [showSalesLogin, setShowSalesLogin] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | undefined>();
  const [showWizard, setShowWizard] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);

  // Check localStorage on mount and validate token
  useEffect(() => {
    const checkAuthStatus = async () => {
      if (salesAPI.isLoggedIn()) {
        try {
          // First try to get user from localStorage for instant loading
          const storedUser = salesAPI.getStoredUser();
          if (storedUser) {
            setSalesUser(storedUser);
            setUserRole(storedUser.role === 'super' ? 'super' : 'sales');
          }

          // Then verify token is still valid in the background
          const response = await salesAPI.getProfile();
          setSalesUser(response.user);
          setUserRole(response.user.role === 'super' ? 'super' : 'sales');
        } catch (error) {
          // Token is invalid, clear storage
          salesAPI.logout();
          setSalesUser(null);
          setUserRole('normal');
        }
      }
    };

    checkAuthStatus();
  }, []);

  // Show wizard on initial load if no product is selected (only once)
  useEffect(() => {
    if (!hasInitialized && !selectedProduct) {
      setShowWizard(true);
      setHasInitialized(true);
    }
  }, [selectedProduct, hasInitialized]);

  const handleSalesLogin = (user: SalesUser) => {
    console.log('🎯 App.tsx - handleSalesLogin - user:', user);
    console.log('🎯 App.tsx - user.role:', user.role);
    setSalesUser(user);
    const newRole = user.role === 'super' ? 'super' : 'sales';
    console.log('🎯 App.tsx - setting userRole to:', newRole);
    setUserRole(newRole);
    setShowSalesLogin(false);
    // Auth data is already stored by the API
  };

  const handleSalesLogout = () => {
    setSalesUser(null);
    setUserRole('normal');
    salesAPI.logout();
  };

  const handleShowSalesLogin = () => {
    setShowSalesLogin(true);
  };

  const handleWizardComplete = (product: Product, config: any) => {
    setSelectedProduct(product);
    setShowWizard(false);
  };

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setShowWizard(false);
  };

  return (
    <ConfigurationProvider>
      <SalesLoginModal 
        isOpen={showSalesLogin} 
        onClose={() => setShowSalesLogin(false)}
        onLogin={handleSalesLogin}
      />
      <ConfigurationWizard 
        isOpen={showWizard && !selectedProduct}
        onClose={() => {
          // Only allow closing if we have a product selected
          if (selectedProduct) {
            setShowWizard(false);
          }
        }}
        onComplete={handleWizardComplete}
      />
      <DisplayConfigurator 
        userRole={userRole}
        salesUser={salesUser}
        initialSelectedProduct={selectedProduct}
        onProductSelect={handleProductSelect}
      />
    </ConfigurationProvider>
  );
}

export default App;