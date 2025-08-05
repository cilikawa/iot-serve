const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

// 测试配置
const config = {
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
};

// 测试函数
async function testAPI() {
  console.log('🧪 开始API测试...\n');

  try {
    // 1. 健康检查
    console.log('1. 测试健康检查...');
    const healthResponse = await axios.get(`${BASE_URL}/api/health`, config);
    console.log('✅ 健康检查通过:', healthResponse.data);
    console.log('');

    // 2. 获取最新数据
    console.log('2. 测试获取最新数据...');
    const latestResponse = await axios.get(`${BASE_URL}/api/latest`, config);
    console.log('✅ 获取最新数据成功:', {
      success: latestResponse.data.success,
      dataCount: latestResponse.data.data?.length || 0
    });
    console.log('');

    // 3. 获取数据统计
    console.log('3. 测试获取数据统计...');
    const statsResponse = await axios.get(`${BASE_URL}/api/stats`, config);
    console.log('✅ 获取数据统计成功:', statsResponse.data.stats);
    console.log('');

    // 4. 获取数据标识符
    console.log('4. 测试获取数据标识符...');
    const identifiersResponse = await axios.get(`${BASE_URL}/api/identifiers`, config);
    console.log('✅ 获取数据标识符成功:', {
      count: identifiersResponse.data.count,
      identifiers: identifiersResponse.data.identifiers?.map(i => i.identifier) || []
    });
    console.log('');

    // 5. 手动触发数据获取
    console.log('5. 测试手动触发数据获取...');
    const fetchResponse = await axios.post(`${BASE_URL}/api/fetch`, {}, config);
    console.log('✅ 手动触发数据获取成功:', {
      success: fetchResponse.data.success,
      dataCount: fetchResponse.data.dataCount,
      executionTime: fetchResponse.data.executionTime
    });
    console.log('');

    // 6. 测试药品剂量查询（如果有k0-k3数据）
    console.log('6. 测试药品剂量查询...');
    for (let i = 0; i < 4; i++) {
      try {
        const medicineResponse = await axios.get(`${BASE_URL}/api/medicine/${i}`, config);
        if (medicineResponse.data.success) {
          console.log(`✅ 药品 ${i} 剂量查询成功:`, {
            medicineIndex: medicineResponse.data.medicineIndex,
            dose: medicineResponse.data.dose
          });
        } else {
          console.log(`⚠️ 药品 ${i} 剂量查询: ${medicineResponse.data.message}`);
        }
      } catch (error) {
        console.log(`❌ 药品 ${i} 剂量查询失败:`, error.response?.data?.error || error.message);
      }
    }
    console.log('');

    // 7. 测试历史数据查询（使用第一个可用的标识符）
    if (identifiersResponse.data.identifiers?.length > 0) {
      const firstIdentifier = identifiersResponse.data.identifiers[0].identifier;
      console.log(`7. 测试历史数据查询 (${firstIdentifier})...`);
      try {
        const historyResponse = await axios.get(`${BASE_URL}/api/history/${firstIdentifier}?limit=5`, config);
        console.log('✅ 历史数据查询成功:', {
          identifier: historyResponse.data.identifier,
          dataCount: historyResponse.data.data?.length || 0
        });
      } catch (error) {
        console.log('❌ 历史数据查询失败:', error.response?.data?.error || error.message);
      }
      console.log('');
    }

    console.log('🎉 所有API测试完成！');

  } catch (error) {
    console.error('❌ API测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
    process.exit(1);
  }
}

// 运行测试
if (require.main === module) {
  testAPI();
}

module.exports = { testAPI }; 