import React from 'react';
import { Alert, AlertTitle, AlertDescription, Badge, Box, VStack, HStack, Text } from '@chakra-ui/react';
import { getTestModeMessage } from '@/config/payment';

interface TestModeAlertProps {
  show?: boolean;
  variant?: 'info' | 'warning' | 'success';
}

const TestModeAlert: React.FC<TestModeAlertProps> = ({ 
  show = true, 
  variant = 'info' 
}) => {
  const testModeInfo = getTestModeMessage();
  
  if (!show || !testModeInfo) {
    return null;
  }

  return (
    <Alert 
      status={variant === 'info' ? 'info' : variant === 'warning' ? 'warning' : 'success'}
      variant="subtle"
      flexDirection="column"
      alignItems="flex-start"
      justifyContent="flex-start"
      textAlign="left"
      height="auto"
      p={4}
      borderRadius="md"
      border="1px solid"
      borderColor={variant === 'info' ? 'blue.200' : variant === 'warning' ? 'orange.200' : 'green.200'}
      bg={variant === 'info' ? 'blue.50' : variant === 'warning' ? 'orange.50' : 'green.50'}
    >
      <HStack spacing={2} mb={2}>
        <AlertTitle fontSize="md" fontWeight="semibold">
          {testModeInfo.title}
        </AlertTitle>
        <Badge 
          colorScheme={variant === 'info' ? 'blue' : variant === 'warning' ? 'orange' : 'green'}
          variant="subtle"
          fontSize="xs"
        >
          测试模式
        </Badge>
      </HStack>
      
      <AlertDescription fontSize="sm" color="gray.700" mb={3}>
        {testModeInfo.message}
      </AlertDescription>
      
      <Box>
        <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={2}>
          测试配置详情：
        </Text>
        <VStack spacing={1} align="stretch">
          {testModeInfo.details.map((detail, index) => (
            <HStack key={index} spacing={2} fontSize="xs">
              <Text color="gray.500" minW="80px">
                {detail.split(':')[0]}:
              </Text>
              <Badge 
                colorScheme="gray" 
                variant="outline" 
                fontSize="xs"
                px={2}
                py={1}
              >
                {detail.split(':')[1]}
              </Badge>
            </HStack>
          ))}
        </VStack>
      </Box>
    </Alert>
  );
};

export default TestModeAlert;
