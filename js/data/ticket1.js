window.DTU_DATA = window.DTU_DATA || {};

window.DTU_DATA.ticket1 = {
  id: 'ticket1',
  badge: 'Sample Test · Đề mẫu chính thức',
  title: 'Ticket 1: Speaking Level 3',
  subtitle: 'Cấu trúc đề thi chuẩn 3 phần (10 điểm): Social Interaction, Solution Discussion, Topic Development',
  parts: {
    part1: {
      title: 'PART I: Social Interaction (3 marks)',
      topic: 'Let’s talk about food.',
      topicVi: 'Hãy cùng nói về chủ đề đồ ăn.',
      questions: [
        {
          id: 't1-p1-q1',
          question: 'What food do you eat to give you energy?',
          questionVi: 'Bạn thường ăn món gì để có năng lượng?',
          isGeneratedHint: true,
          answer: 'I usually eat rice, eggs, and bananas because they give me good energy for studying and working.',
          answerVi: 'Tôi thường ăn cơm, trứng và chuối vì chúng cung cấp cho tôi nguồn năng lượng tốt để học tập và làm việc.'
        },
        {
          id: 't1-p1-q2',
          question: 'Do you think you have a balanced diet?',
          questionVi: 'Bạn có nghĩ mình có một chế độ ăn uống cân bằng không?',
          isGeneratedHint: true,
          answer: 'Yes, I think so. I try to eat enough vegetables, protein, and fruit every day, and I limit fast food.',
          answerVi: 'Có, tôi nghĩ vậy. Tôi cố gắng ăn đủ rau xanh, chất đạm và trái cây mỗi ngày, đồng thời hạn chế đồ ăn nhanh.'
        }
      ]
    },
    part2: {
      title: 'PART II: Solution Discussion (4 marks)',
      situation: 'You are going to your friend’s birthday party next weekend.',
      situationVi: 'Cuối tuần tới bạn sẽ đi dự tiệc sinh nhật của bạn mình.',
      imageNote: 'Minh họa gốc trong đề: Sảnh tiệc sinh nhật trang trí bóng bay (bối cảnh tiệc sinh nhật trong nhà).',
      options: ['A uniform (Đồng phục)', 'Comfortable clothes (Quần áo thoải mái)', 'Stylish clothes (Quần áo thời trang / phong cách)'],
      questions: [
        {
          id: 't1-p2-q1',
          question: 'Do you prefer wearing a uniform, comfortable clothes, or stylish clothes?',
          questionVi: 'Bạn thích mặc đồng phục, quần áo thoải mái hay quần áo thời trang hơn?',
          isGeneratedHint: true,
          answer: 'I prefer wearing comfortable clothes, or smart-casual stylish clothes that are still easy to move in.',
          answerVi: 'Tôi thích mặc quần áo thoải mái, hoặc đồ thời trang lịch sự nhẹ nhàng nhưng vẫn dễ di chuyển.'
        },
        {
          id: 't1-p2-q2',
          question: 'Can you explain your choice?',
          questionVi: 'Bạn có thể giải thích lựa chọn của mình không?',
          isGeneratedHint: true,
          answer: 'At a birthday party, I want to enjoy food, play games, and talk with friends without feeling uncomfortable. A uniform is too formal for a weekend party, while comfortable clothes help me relax and still look neat.',
          answerVi: 'Ở tiệc sinh nhật, tôi muốn thưởng thức đồ ăn, chơi trò chơi và trò chuyện với bạn bè mà không thấy khó chịu. Đồng phục quá trang trọng cho tiệc cuối tuần, còn quần áo thoải mái giúp tôi thư giãn mà vẫn gọn gàng.'
        }
      ]
    },
    part3: {
      title: 'PART III: Topic Development (3 marks)',
      topicTitle: 'Talk about healthy eating.',
      prompt: 'Many people believe that healthy eating is important to young people. Talk about your healthy diet, using the suggestions below, or your own ideas.',
      promptVi: 'Nhiều người tin rằng ăn uống lành mạnh rất quan trọng đối với người trẻ. Hãy nói về chế độ ăn lành mạnh của bạn, sử dụng các gợi ý dưới đây hoặc ý tưởng riêng của bạn.',
      mindmap: {
        center: 'Your healthy diet',
        branches: [
          { title: 'Healthy foods', items: ['Fresh fruits & vegetables', 'Whole grains (brown rice)', 'Lean protein (fish, eggs, beans)'] },
          { title: 'Foods to avoid', items: ['Sugary drinks & sweets', 'Fast food & fried food', 'Salty snacks'] },
          { title: 'Tips for eating well', items: ['Eat regular meals, don’t skip breakfast', 'Drink plenty of water', 'Cook at home & control portions'] },
          { title: 'Your ideas', items: ['Combine with daily exercise', 'Get enough sleep', 'Enjoy treats in moderation'] }
        ]
      },
      sampleNote: 'Đề mẫu Ticket 1 liên kết trực tiếp với Unit 1 · Topic 2 (Healthy Eating). Bạn có thể luyện bài nói mẫu hoàn chỉnh ở nút bên dưới.',
      linkedUnitId: 'unit1',
      linkedTopicIndex: 1
    }
  }
};
