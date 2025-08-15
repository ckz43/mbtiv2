import React, { useState } from 'react';
import {
  Box,
  Button,
  VStack,
  HStack,
  Text,
  Heading,
  Divider,
  useToast,
  Spinner,
  Badge,
  Card,
  CardBody,
  CardHeader,
  SimpleGrid
} from '@chakra-ui/react';
import { FaWechat, FaCreditCard, FaInfoCircle } from 'react-icons/fa';
import TestModeAlert from '@/components/payment/TestModeAlert';
import { createPaymentOrder, invokeWechatPay } from '@/utils/payment';
import { isTestMode, getPaymentInfo } from '@/config/payment';

interface PaymentProduct {
  id: string;
  name: string;
  price: number;
  description: string;
  features: string[];
}

const PaymentPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<PaymentProduct | null>(null);
  const toast = useToast();

  const products: PaymentProduct[] = [
    {
      id: 'basic',
      name: '基础版',
      price: 9.9,
      description: '适合个人用户的基础功能',
      features: ['MBTI测试', '基础报告', '7天有效期']
    },
    {
      id: 'premium',
      name: '高级版',
      price: 19.9,
      description: '适合专业用户的完整功能',
      features: ['MBTI测试', '详细报告', '30天有效期', '专家解读']
    },
    {
      id: 'enterprise',
      name: '企业版',
      price: 99.9,
      description: '适合企业团队的专业服务',
      features: ['团队测试', '批量报告', '90天有效期', '专家咨询', '数据分析']
    }
  ];

  const handleProductSelect = (product: PaymentProduct) => {
    setSelectedProduct(product);
  };

  const handlePayment = async () => {
    if (!selectedProduct) {
      toast({
        title: '请选择产品',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setLoading(true);
    try {
      // 创建支付订单
      const paymentConfig = await createPaymentOrder(
        selectedProduct.price,
        selectedProduct.name
      );

      if (!paymentConfig) {
        throw new Error('创建支付订单失败');
      }

      // 调用支付
      const result = await invokeWechatPay(paymentConfig);

      if (result.success) {
        toast({
          title: '支付成功',
          description: result.message,
          status: 'success',
          duration: 5000,
          isClosable: true,
        });

        // 如果是测试模式，显示测试信息
        if (result.isTestMode && result.testInfo) {
          console.log('测试模式支付信息:', result.testInfo);
        }
      } else {
        toast({
          title: '支付失败',
          description: result.message,
          status: 'error',
          duration: 5000,
          isClosable: true,
        });
      }
    } catch (error) {
      console.error('支付处理失败:', error);
      toast({
        title: '支付处理失败',
        description: error instanceof Error ? error.message : '未知错误',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const paymentInfo = getPaymentInfo();

  return (
    <Box maxW="1200px" mx="auto" p={6}>
      <VStack spacing={8} align="stretch">
        {/* 页面标题 */}
        <Box textAlign="center">
          <Heading size="lg" mb={2}>
            选择您的MBTI测试套餐
          </Heading>
          <Text color="gray.600">
            选择最适合您需求的测试版本，开始您的MBTI人格探索之旅
          </Text>
        </Box>

        {/* 测试模式提示 */}
        <TestModeAlert 
          show={isTestMode()} 
          variant="info"
        />

        {/* 支付状态信息 */}
        <Card variant="outline">
          <CardBody>
            <HStack spacing={4} justify="center">
              <Badge 
                colorScheme={paymentInfo.enabled ? 'green' : 'red'}
                variant="subtle"
                px={3}
                py={1}
              >
                支付功能: {paymentInfo.enabled ? '已启用' : '已禁用'}
              </Badge>
              <Badge 
                colorScheme={paymentInfo.testMode ? 'blue' : 'gray'}
                variant="subtle"
                px={3}
                py={1}
              >
                测试模式: {paymentInfo.testMode ? '已启用' : '已禁用'}
              </Badge>
              <Badge 
                colorScheme={paymentInfo.wechat.enabled ? 'green' : 'gray'}
                variant="subtle"
                px={3}
                py={1}
              >
                微信支付: {paymentInfo.wechat.enabled ? '已启用' : '已禁用'}
              </Badge>
            </HStack>
          </CardBody>
        </Card>

        {/* 产品选择 */}
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
          {products.map((product) => (
            <Card
              key={product.id}
              variant={selectedProduct?.id === product.id ? 'filled' : 'outline'}
              cursor="pointer"
              onClick={() => handleProductSelect(product)}
              _hover={{ shadow: 'md' }}
              transition="all 0.2s"
            >
              <CardHeader textAlign="center" pb={2}>
                <VStack spacing={2}>
                  <Heading size="md">{product.name}</Heading>
                  <Text fontSize="2xl" fontWeight="bold" color="blue.500">
                    ¥{product.price}
                  </Text>
                </VStack>
              </CardHeader>
              <CardBody pt={0}>
                <VStack spacing={3} align="stretch">
                  <Text fontSize="sm" color="gray.600" textAlign="center">
                    {product.description}
                  </Text>
                  <Divider />
                  <VStack spacing={2} align="stretch">
                    {product.features.map((feature, index) => (
                      <HStack key={index} spacing={2}>
                        <FaInfoCircle color="green" size="12" />
                        <Text fontSize="sm">{feature}</Text>
                      </HStack>
                    ))}
                  </VStack>
                </VStack>
              </CardBody>
            </Card>
          ))}
        </SimpleGrid>

        {/* 支付按钮 */}
        {selectedProduct && (
          <Box textAlign="center">
            <VStack spacing={4}>
              <Text fontSize="lg" fontWeight="medium">
                已选择: <Badge colorScheme="blue" variant="subtle">{selectedProduct.name}</Badge>
              </Text>
              <Text fontSize="xl" fontWeight="bold" color="blue.500">
                支付金额: ¥{selectedProduct.price}
              </Text>
              <Button
                leftIcon={<FaWechat />}
                colorScheme="green"
                size="lg"
                onClick={handlePayment}
                isLoading={loading}
                loadingText="处理中..."
                disabled={!paymentInfo.enabled}
              >
                {isTestMode() ? '测试支付' : '立即支付'}
              </Button>
              {!paymentInfo.enabled && (
                <Text fontSize="sm" color="red.500">
                  支付功能已禁用，请联系管理员
                </Text>
              )}
            </VStack>
          </Box>
        )}

        {/* 支付说明 */}
        <Card variant="outline">
          <CardHeader>
            <Heading size="md">支付说明</Heading>
          </CardHeader>
          <CardBody>
            <VStack spacing={3} align="stretch">
              <HStack spacing={2}>
                <FaWechat color="green" />
                <Text>支持微信支付，请在微信中打开页面</Text>
              </HStack>
              <HStack spacing={2}>
                <FaCreditCard color="blue" />
                <Text>支付成功后，测试结果将立即生效</Text>
              </HStack>
              {isTestMode() && (
                <HStack spacing={2}>
                  <FaInfoCircle color="blue" />
                  <Text color="blue.600">
                    当前为测试模式，支付将模拟成功，不会产生真实扣款
                  </Text>
                </HStack>
              )}
            </VStack>
          </CardBody>
        </Card>
      </VStack>
    </Box>
  );
};

export default PaymentPage;
